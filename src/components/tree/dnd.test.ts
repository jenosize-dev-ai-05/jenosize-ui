import { describe, expect, it, vi } from "vitest";

import { outdentSteps, rowHitbox, structurallyAllowed, toMove, type MoveContext, type Rect } from "./dnd";

/* The drop geometry and the structural veto, both PURE.
 *
 * `rowHitbox` takes its rect as an argument rather than reading the DOM, which is what makes the
 * BOUNDARY cases assertable rather than approximable — and it is the reason this file can exist at
 * all, since jsdom returns zeros from `getBoundingClientRect()`. */

/** A 36px row at y = 100…136, indented one 20px step. */
const ROW: Rect = { top: 100, bottom: 136, left: 40, height: 36 };

const branch = { indent: 20, depth: 2, canHaveChildren: true };
const leaf = { indent: 20, depth: 2, canHaveChildren: false };

const at = (y: number, x = 200) => ({ x, y });

/** A one-level chain: `child` sits under `parent`, and nothing is above that. */
const ancestorAt = (id: string, up: number) => (id === "child" && up === 1 ? "parent" : null);

describe("rowHitbox — the three bands", () => {
  it("1 · top 25% is `before`, bottom 25% is `after`, the middle 50% is `child`", () => {
    expect(rowHitbox(at(101), ROW, branch)).toBe("before");
    expect(rowHitbox(at(105), ROW, branch)).toBe("before");
    expect(rowHitbox(at(118), ROW, branch)).toBe("child");
    expect(rowHitbox(at(130), ROW, branch)).toBe("after");
    expect(rowHitbox(at(135), ROW, branch)).toBe("after");
  });

  it("1b · the boundaries belong to the OUTER band, so the three bands tile the row exactly once", () => {
    // 100 + 36×0.25 = 109 exactly, and 100 + 36×0.75 = 127 exactly.
    expect(rowHitbox(at(108.9), ROW, branch)).toBe("before");
    expect(rowHitbox(at(109), ROW, branch)).toBe("child");
    expect(rowHitbox(at(126.9), ROW, branch)).toBe("child");
    expect(rowHitbox(at(127), ROW, branch)).toBe("after");
    // …and both extremes are inside the row.
    expect(rowHitbox(at(100), ROW, branch)).toBe("before");
    expect(rowHitbox(at(136), ROW, branch)).toBe("after");
  });

  it("1c · `child` is refused when the target cannot hold children — the middle splits instead", () => {
    // A leaf must still ACCEPT a drop; a dead middle band would make half of every leaf inert.
    expect(rowHitbox(at(110), ROW, leaf)).toBe("before");
    expect(rowHitbox(at(118), ROW, leaf)).toBe("after");
    expect(rowHitbox(at(117), ROW, leaf)).toBe("before");
  });

  it("1d · a point outside the row, or a zero-height row, is `null`", () => {
    expect(rowHitbox(at(99), ROW, branch)).toBeNull();
    expect(rowHitbox(at(137), ROW, branch)).toBeNull();
    expect(rowHitbox(at(100), { ...ROW, height: 0, bottom: 100 }, branch)).toBeNull();
  });
});

describe("outdentSteps — the horizontal read", () => {
  it("counts whole indent steps LEFT of the row, clamped to its depth", () => {
    expect(outdentSteps(at(118, 200), ROW, branch)).toBe(0);
    expect(outdentSteps(at(118, 40), ROW, branch)).toBe(0);
    // 21px left of the row edge is one whole step.
    expect(outdentSteps(at(118, 19), ROW, branch)).toBe(1);
    expect(outdentSteps(at(118, 0), ROW, branch)).toBe(2);
    // Clamped: there is nothing shallower than a root.
    expect(outdentSteps(at(118, -100), ROW, branch)).toBe(2);
    expect(outdentSteps(at(118, -100), ROW, { ...branch, depth: 0 })).toBe(0);
  });

  it("a zero indent yields no outdent rather than dividing by zero", () => {
    expect(outdentSteps(at(118, 0), ROW, { ...branch, indent: 0 })).toBe(0);
  });
});

describe("toMove — the outdent walk", () => {
  it("`after` with steps walks UP to the ancestor", () => {
    expect(toMove("moved", "child", "after", 1, ancestorAt)).toEqual({ id: "moved", target: "parent", position: "after" });
  });

  it("`before` never outdents — there is no shallower slot above a row to mean", () => {
    expect(toMove("moved", "child", "before", 1, ancestorAt)).toEqual({ id: "moved", target: "child", position: "before" });
  });

  it("no steps, or no such ancestor, keeps the literal target", () => {
    expect(toMove("moved", "child", "after", 0, ancestorAt)).toEqual({ id: "moved", target: "child", position: "after" });
    expect(toMove("moved", "root", "after", 3, ancestorAt)).toEqual({ id: "moved", target: "root", position: "after" });
  });
});

/* ─────────────────────────────────────────────────────── the structural veto */

/*  a          index 0 of 3
 *   a1        index 0 of 2   (child of a)
 *   a2        index 1 of 2
 *  b          index 1 of 3
 *  lazy       index 2 of 3   unfetched branch
 *  off                       disabled
 */
const TREE: Record<string, { parent: string | null; index: number; siblings: number; descendants: string[] }> = {
  a: { parent: null, index: 0, siblings: 3, descendants: ["a", "a1", "a2"] },
  a1: { parent: "a", index: 0, siblings: 2, descendants: ["a1"] },
  a2: { parent: "a", index: 1, siblings: 2, descendants: ["a2"] },
  b: { parent: null, index: 1, siblings: 3, descendants: ["b"] },
  lazy: { parent: null, index: 2, siblings: 3, descendants: ["lazy"] },
  off: { parent: null, index: 3, siblings: 4, descendants: ["off"] },
};

function ctx(overrides: Partial<MoveContext<string>> = {}): MoveContext<string> {
  return {
    isDescendant: (id, candidate) => TREE[id]?.descendants.includes(candidate) ?? false,
    isDisabled: (id) => id === "off",
    isUnloaded: (id) => id === "lazy",
    parentOf: (id) => TREE[id]?.parent ?? null,
    indexOf: (id) => TREE[id]?.index ?? -1,
    siblingCountOf: (id) => TREE[id]?.siblings ?? 0,
    isFiltering: false,
    ...overrides,
  };
}

describe("structurallyAllowed", () => {
  it("2 · refuses `id === target`", () => {
    expect(structurallyAllowed({ id: "a", target: "a", position: "after" }, ctx())).toBe(false);
  });

  it("3 · refuses a target inside the moved subtree, at any depth", () => {
    // THE damaging case: it detaches the subtree from the tree entirely.
    expect(structurallyAllowed({ id: "a", target: "a1", position: "child" }, ctx())).toBe(false);
    expect(structurallyAllowed({ id: "a", target: "a2", position: "before" }, ctx())).toBe(false);
    // …and the other direction is fine.
    expect(structurallyAllowed({ id: "a1", target: "b", position: "after" }, ctx())).toBe(true);
  });

  it("4 · refuses `child` into an UNLOADED branch, but allows before/after it", () => {
    expect(structurallyAllowed({ id: "a", target: "lazy", position: "child" }, ctx())).toBe(false);
    expect(structurallyAllowed({ id: "a", target: "lazy", position: "before" }, ctx())).toBe(true);
  });

  it("5 · refuses when EITHER end is disabled", () => {
    expect(structurallyAllowed({ id: "off", target: "a", position: "after" }, ctx())).toBe(false);
    expect(structurallyAllowed({ id: "a1", target: "off", position: "after" }, ctx())).toBe(false);
  });

  it("6 · refuses everything while filtering", () => {
    const filtering = ctx({ isFiltering: true });
    expect(structurallyAllowed({ id: "a1", target: "b", position: "after" }, filtering)).toBe(false);
    expect(structurallyAllowed({ id: "a1", target: "b", position: "child" }, filtering)).toBe(false);
  });

  it("7 · refuses a NO-OP, in all three spellings", () => {
    // `a1` is already immediately before `a2`.
    expect(structurallyAllowed({ id: "a1", target: "a2", position: "before" }, ctx())).toBe(false);
    // …and `a2` is already immediately after `a1`.
    expect(structurallyAllowed({ id: "a2", target: "a1", position: "after" }, ctx())).toBe(false);
    // `a2` is already the LAST child of `a`, and `child` appends.
    expect(structurallyAllowed({ id: "a2", target: "a", position: "child" }, ctx())).toBe(false);
  });

  it("7b · but the FIRST child dropped onto its own parent really does move", () => {
    // `child` appends, so `a1` → last is a genuine reorder. Being a direct child is not enough.
    expect(structurallyAllowed({ id: "a1", target: "a", position: "child" }, ctx())).toBe(true);
  });

  it("7c · a real reorder among siblings is allowed", () => {
    expect(structurallyAllowed({ id: "a1", target: "a2", position: "after" }, ctx())).toBe(true);
    expect(structurallyAllowed({ id: "b", target: "a", position: "before" }, ctx())).toBe(true);
  });
});

describe("the caller's `canMove` runs LAST", () => {
  it("8 · it is never consulted for a move the structural rules already refused", () => {
    /* The ordering matters both ways: a caller must not be asked about impossible moves, and must not
     * be able to authorise one. Mirrors `useTree`'s composition. */
    const callerVeto = vi.fn(() => true);
    const gate = (move: Parameters<typeof structurallyAllowed<string>>[0]) => (structurallyAllowed(move, ctx()) ? callerVeto() : false);

    expect(gate({ id: "a", target: "a1", position: "child" })).toBe(false);
    expect(callerVeto).not.toHaveBeenCalled();

    expect(gate({ id: "a1", target: "b", position: "after" })).toBe(true);
    expect(callerVeto).toHaveBeenCalledOnce();
  });
});
