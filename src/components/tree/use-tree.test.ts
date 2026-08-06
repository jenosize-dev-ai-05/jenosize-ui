import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ancestorIds, applyTreeMove, attachChildren, isBranch, isDescendant, walkTree, type TreeNode } from "./nodes";
import { useTree, type UseTreeOptions } from "./use-tree";

/* The state layer's contract, asserted WITHOUT rendering a tree.
 *
 * The invariants here are the ones that actually bite in a hierarchy: an empty branch read as a
 * leaf, an expansion set that grows forever across reloads, and a move that detaches a subtree from
 * the tree by dropping it into itself. */

const TREE = [
  {
    id: "a",
    label: "Alpha",
    children: [
      { id: "a1", label: "Alpha one" },
      { id: "a2", label: "Alpha two", children: [{ id: "a2x", label: "Deep" }] },
    ],
  },
  { id: "b", label: "Bravo", children: [{ id: "b1", label: "Bravo one" }] },
  { id: "c", label: "Charlie" },
] as const satisfies readonly TreeNode<string>[];

type Ids = (typeof TREE)[number]["id"] | "a1" | "a2" | "a2x" | "b1";

function setup(overrides: Partial<UseTreeOptions<Ids>> = {}) {
  return renderHook((props: Partial<UseTreeOptions<Ids>>) => useTree<Ids>({ nodes: TREE as readonly TreeNode<Ids>[], ...props }), {
    initialProps: overrides,
  });
}

const ids = (result: { current: { visible: readonly { node: { id: string } }[] } }) => result.current.visible.map((v) => v.node.id);

/** A set as a stable, comparable list. One disable here instead of at every assertion below. */
// eslint-disable-next-line unicorn/no-array-sort -- `toSorted` needs ES2023; the lib target is ES2021
const sortedIds = (set: Iterable<string>) => [...set].sort((a, b) => a.localeCompare(b));

describe("useTree — branch-ness", () => {
  it("1 · `children: []` is a BRANCH, not a leaf", () => {
    const nodes: TreeNode<"empty">[] = [{ id: "empty", label: "Empty folder", children: [] }];
    expect(isBranch(nodes[0]!)).toBe(true);

    const { result } = renderHook(() => useTree({ nodes }));
    expect(result.current.isBranch("empty")).toBe(true);
    // It expands — to nothing, which is what `emptyMessage` is for.
    act(() => result.current.expand("empty"));
    expect(result.current.expanded.has("empty")).toBe(true);
    expect(result.current.visible.map((v) => v.node.id)).toEqual(["empty"]);
  });

  it("2 · `hasChildren: true` with no `children` is a branch that yields nothing when expanded", () => {
    const nodes: TreeNode<"lazy">[] = [{ id: "lazy", label: "Not fetched yet", hasChildren: true }];
    expect(isBranch(nodes[0]!)).toBe(true);

    const { result } = renderHook(() => useTree({ nodes }));
    act(() => result.current.expand("lazy"));
    expect(result.current.visible).toHaveLength(1);
  });

  it("3 · `hasChildren: false` beats a non-empty `children`", () => {
    const nodes: TreeNode<"leafish" | "kid">[] = [
      { id: "leafish", label: "Looks like a branch", hasChildren: false, children: [{ id: "kid", label: "Hidden" }] },
    ];
    expect(isBranch(nodes[0]!)).toBe(false);

    const { result } = renderHook(() => useTree({ nodes }));
    act(() => result.current.expand("leafish"));
    expect(result.current.visible.map((v) => v.node.id)).toEqual(["leafish"]);
  });
});

describe("useTree — the visible list", () => {
  it("4 · is pre-order and expansion-respecting", () => {
    const { result } = setup({ defaultExpanded: ["b"] });
    expect(ids(result)).toEqual(["a", "b", "b1", "c"]);
  });

  it("4b · a deeper expansion nests in place", () => {
    const { result } = setup({ defaultExpanded: ["a", "a2"] });
    expect(ids(result)).toEqual(["a", "a1", "a2", "a2x", "b", "c"]);
  });

  it("5 · `depth` is 0-based from the root", () => {
    const { result } = setup({ defaultExpanded: ["a", "a2"] });
    const byId = new Map(result.current.visible.map((v) => [v.node.id, v]));
    expect(byId.get("a")!.depth).toBe(0);
    expect(byId.get("a1")!.depth).toBe(1);
    expect(byId.get("a2x")!.depth).toBe(2);
    expect(byId.get("a1")!.parentId).toBe("a");
    expect(byId.get("a")!.parentId).toBeNull();
  });

  it("6 · `index`/`siblingCount` count rendered siblings", () => {
    const { result } = setup({ defaultExpanded: ["a"] });
    const byId = new Map(result.current.visible.map((v) => [v.node.id, v]));
    expect(byId.get("a")!.siblingCount).toBe(3);
    expect(byId.get("c")!.index).toBe(2);
    expect(byId.get("a1")!.siblingCount).toBe(2);
    expect(byId.get("a2")!.index).toBe(1);
  });
});

describe("useTree — expansion actions", () => {
  it("7 · `expandAll()` walks the whole SOURCE tree, not the visible slice", () => {
    const { result } = setup();
    act(() => result.current.expandAll());
    // `a2` is a grandchild of a collapsed branch and is expanded anyway.
    expect(sortedIds(result.current.expanded)).toEqual(["a", "a2", "b"]);
    expect(ids(result)).toEqual(["a", "a1", "a2", "a2x", "b", "b1", "c"]);
  });

  it("7b · `expandAll()` leaves UNLOADED branches closed", () => {
    const nodes: TreeNode<"lazy" | "real" | "kid">[] = [
      { id: "lazy", label: "Not fetched", hasChildren: true },
      { id: "real", label: "Fetched", children: [{ id: "kid", label: "Kid" }] },
    ];
    const { result } = renderHook(() => useTree({ nodes }));
    act(() => result.current.expandAll());
    expect([...result.current.expanded]).toEqual(["real"]);
  });

  it("7c · `expandSiblings()` expands the whole level in ONE commit", () => {
    /* The regression test for a bug that only showed up in a browser: `*` was a loop over `expand()`,
     * and each call rebuilt the set from the same rendered value, so the last write discarded the
     * rest. Asserting the SET (not just "something expanded") is what makes it visible, and asserting
     * the commit COUNT is what keeps it one keystroke → one callback. */
    const onExpandedChange = vi.fn();
    const { result } = setup({ defaultExpanded: ["a"], onExpandedChange });
    act(() => result.current.expandSiblings("a1"));

    // `a1` is a leaf, `a2` is a branch — both are siblings, and only a branch can expand.
    expect(sortedIds(result.current.expanded)).toEqual(["a", "a2"]);
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
  });

  it("7d · `expandSiblings()` leaves the PARENT's siblings alone", () => {
    const { result } = setup({ defaultExpanded: ["a"] });
    act(() => result.current.expandSiblings("a2"));
    // `b` is a branch at the root level and must stay closed — that is what makes `*` level-scoped.
    expect(result.current.expanded.has("b")).toBe(false);
  });

  it("7e · `expandSiblings()` on an unknown or invisible id is a no-op", () => {
    const onExpandedChange = vi.fn();
    const { result } = setup({ onExpandedChange });
    act(() => result.current.expandSiblings("a1"));
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it("7f · two granular `expand()` calls in ONE tick both survive", () => {
    // The general form of the same bug. Every mutation builds from the last COMMIT, not the last
    // render, so a caller looping over the granular actions is no longer silently lossy.
    const { result } = setup();
    act(() => {
      result.current.expand("a");
      result.current.expand("b");
    });
    expect(sortedIds(result.current.expanded)).toEqual(["a", "b"]);
  });

  it("8 · `collapseAll()` empties the set and leaves `nodes` untouched", () => {
    const { result } = setup({ defaultExpanded: ["a", "b"] });
    act(() => result.current.collapseAll());
    expect(result.current.expanded.size).toBe(0);
    expect(result.current.nodes).toBe(TREE);
  });

  it("9 · `revealNode(deep)` expands every ancestor and NOT the node itself", () => {
    const { result } = setup();
    act(() => result.current.revealNode("a2x"));
    expect(sortedIds(result.current.expanded)).toEqual(["a", "a2"]);
    expect(result.current.expanded.has("a2x")).toBe(false);
    expect(ids(result)).toContain("a2x");
  });

  it("10 · `revealNode` on an unknown id is a no-op, not a throw", () => {
    const onExpandedChange = vi.fn();
    const { result } = setup({ onExpandedChange });
    act(() => result.current.revealNode("nope" as Ids));
    expect(result.current.expanded.size).toBe(0);
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it("10b · `revealNode` on a root commits nothing — there are no ancestors to open", () => {
    const onExpandedChange = vi.fn();
    const { result } = setup({ onExpandedChange });
    act(() => result.current.revealNode("c"));
    expect(onExpandedChange).not.toHaveBeenCalled();
  });
});

describe("useTree — controlled vs uncontrolled", () => {
  it("11 · controlled `expanded` never self-mutates", () => {
    const onExpandedChange = vi.fn();
    const { result } = setup({ expanded: ["a"], onExpandedChange });
    act(() => result.current.toggleExpanded("b"));
    // The prop is unchanged, so the state is unchanged — only the callback fired.
    expect([...result.current.expanded]).toEqual(["a"]);
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    expect(sortedIds(onExpandedChange.mock.calls[0]![0])).toEqual(["a", "b"]);
  });

  it("12 · uncontrolled `defaultExpanded` seeds once, then is ignored", () => {
    const { result, rerender } = setup({ defaultExpanded: ["a"] });
    expect([...result.current.expanded]).toEqual(["a"]);
    rerender({ defaultExpanded: ["b"] });
    expect([...result.current.expanded]).toEqual(["a"]);
  });

  it("13 · a new `nodes` identity does NOT reset expansion", () => {
    const { result, rerender } = renderHook((props: { nodes: readonly TreeNode<Ids>[] }) => useTree<Ids>({ nodes: props.nodes, defaultExpanded: ["a"] }), {
      initialProps: { nodes: TREE as readonly TreeNode<Ids>[] },
    });
    expect([...result.current.expanded]).toEqual(["a"]);
    // Same ids, fresh identity — the shape a refetch produces.
    rerender({ nodes: structuredClone(TREE) as readonly TreeNode<Ids>[] });
    expect([...result.current.expanded]).toEqual(["a"]);
  });

  it("14 · expansion of a DELETED id is dropped on the next commit", () => {
    const withoutB: readonly TreeNode<Ids>[] = [TREE[0] as TreeNode<Ids>, TREE[2] as TreeNode<Ids>];
    const { result, rerender } = renderHook((props: { nodes: readonly TreeNode<Ids>[] }) => useTree<Ids>({ nodes: props.nodes, defaultExpanded: ["a", "b"] }), {
      initialProps: { nodes: TREE as readonly TreeNode<Ids>[] },
    });
    rerender({ nodes: withoutB });
    // Still there until something commits — the set is not rewritten behind the caller's back.
    expect(result.current.expanded.has("b")).toBe(true);
    act(() => result.current.toggleExpanded("c"));
    expect(sortedIds(result.current.expanded)).toEqual(["a", "c"]);
  });
});

describe("nodes.ts — pure helpers", () => {
  it("15 · `ancestorIds` is root-first", () => {
    expect(ancestorIds(TREE, "a2x")).toEqual(["a", "a2"]);
    expect(ancestorIds(TREE, "c")).toEqual([]);
    expect(ancestorIds(TREE, "nope")).toEqual([]);
  });

  it("16 · `isDescendant(id, id)` is true", () => {
    expect(isDescendant(TREE, "a", "a")).toBe(true);
    expect(isDescendant(TREE, "a", "a2x")).toBe(true);
    expect(isDescendant(TREE, "a", "b1")).toBe(false);
    expect(isDescendant(TREE, "nope", "a")).toBe(false);
  });

  it("`walkTree` prunes a subtree when `visit` returns false", () => {
    const seen: string[] = [];
    walkTree(TREE, (node) => {
      seen.push(node.id);
      if (node.id === "a") return false;
    });
    expect(seen).toEqual(["a", "b", "b1", "c"]);
  });

  it("17 · `applyTreeMove` places `before` / `after` / `child` correctly", () => {
    const before = applyTreeMove(TREE, { id: "c", target: "a", position: "before" });
    expect(before.map((n) => n.id)).toEqual(["c", "a", "b"]);

    const after = applyTreeMove(TREE, { id: "a", target: "b", position: "after" });
    expect(after.map((n) => n.id)).toEqual(["b", "a", "c"]);

    const child = applyTreeMove(TREE, { id: "c", target: "b", position: "child" });
    expect(child.map((n) => n.id)).toEqual(["a", "b"]);
    expect(child[1]!.children!.map((n) => n.id)).toEqual(["b1", "c"]);
  });

  it("17b · `applyTreeMove` moves ACROSS parents", () => {
    const next = applyTreeMove(TREE, { id: "a1", target: "b1", position: "after" });
    expect(next[0]!.children!.map((n) => n.id)).toEqual(["a2"]);
    expect(next[1]!.children!.map((n) => n.id)).toEqual(["b1", "a1"]);
  });

  it("18 · `applyTreeMove` into its own descendant is refused, and warns", () => {
    // `vi.spyOn` hands back the EXISTING spy, so a throw before the restore leaks this call into
    // the next test and one failure reads as three. Hence the `finally`.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const next = applyTreeMove(TREE, { id: "a", target: "a2x", position: "child" });
      expect(next).toBe(TREE);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("own subtree"));
    } finally {
      warn.mockRestore();
    }
  });

  it("18b · an unknown id or target is refused", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(applyTreeMove(TREE, { id: "nope", target: "a", position: "after" })).toBe(TREE);
      expect(applyTreeMove(TREE, { id: "a", target: "nope", position: "after" })).toBe(TREE);
      expect(warn).toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });

  it("19 · `applyTreeMove` never mutates its input", () => {
    const frozen: readonly TreeNode<string>[] = deepFreeze(structuredClone(TREE));
    expect(() => applyTreeMove(frozen, { id: "a1", target: "c", position: "before" })).not.toThrow();
    expect(frozen[0]!.children!.map((n) => n.id)).toEqual(["a1", "a2"]);
  });

  it("20 · moving the last child out leaves `children: []`, not `undefined`", () => {
    const next = applyTreeMove(TREE, { id: "b1", target: "c", position: "after" });
    const b = next.find((n) => n.id === "b")!;
    expect(b.children).toEqual([]);
    // …so it is still a branch, per invariant 1.
    expect(isBranch(b)).toBe(true);
  });

  it("`attachChildren` is pure, returns a new array, and no-ops on an unknown id", () => {
    const next = attachChildren(TREE, "c", [{ id: "c1", label: "Charlie one" }]);
    expect(next).not.toBe(TREE);
    expect(next.find((n) => n.id === "c")!.children!.map((n) => n.id)).toEqual(["c1"]);
    // The source is untouched.
    expect(TREE[2].id === "c" && !("children" in TREE[2])).toBe(true);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(attachChildren(TREE, "nope", [])).toBe(TREE);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("nothing was attached"));
    } finally {
      warn.mockRestore();
    }
  });
});

describe("useTree — lookups", () => {
  it("`isDisabled` reads the node's own flag AND `disabledNodes`", () => {
    const nodes: TreeNode<"x" | "y">[] = [
      { id: "x", label: "X", disabled: true },
      { id: "y", label: "Y" },
    ];
    const { result } = renderHook(() => useTree({ nodes, disabledNodes: (n) => n.id === "y" }));
    expect(result.current.isDisabled("x")).toBe(true);
    expect(result.current.isDisabled("y")).toBe(true);
  });

  it("`parentOf` / `nodeById` answer for every node and null-out unknowns", () => {
    const { result } = setup();
    expect(result.current.parentOf("a2x")).toBe("a2");
    expect(result.current.parentOf("a")).toBeNull();
    expect(result.current.parentOf("nope" as Ids)).toBeNull();
    expect(result.current.nodeById("b1")?.label).toBe("Bravo one");
    expect(result.current.nodeById("nope" as Ids)).toBeUndefined();
  });
});

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const key of Object.getOwnPropertyNames(value)) deepFreeze((value as Record<string, unknown>)[key]);
  }
  return value;
}
