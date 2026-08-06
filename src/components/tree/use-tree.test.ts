import { act, configure, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ancestorIds, applyTreeMove, attachChildren, isBranch, isDescendant, walkTree, type TreeNode } from "./nodes";
import { useTree, type UseTreeOptions } from "./use-tree";

import type * as React from "react";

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

  it("7g · `expandSiblings()` FETCHES an unloaded sibling, like `expandAll()`", () => {
    /* `*` used to open them WITHOUT fetching, and an unloaded branch has no group to open: the row
     * reported `aria-expanded="true"` over nothing at all — no children, no skeleton, no failure row.
     * It now fetches instead, which is the easier call than `expandAll`'s: one level of rendered rows
     * is strictly the smaller fan-out. */
    type Id = "lazy" | "real" | "kid" | "leaf";
    const nodes: TreeNode<Id>[] = [
      { id: "leaf", label: "Leaf" },
      { id: "lazy", label: "Not fetched", hasChildren: true },
      { id: "real", label: "Fetched", children: [{ id: "kid", label: "Kid" }] },
    ];
    const loadChildren = vi.fn((_node: TreeNode<Id>) => deferred<readonly TreeNode<Id>[]>().promise);
    const { result } = renderHook(() => useTree<Id>({ nodes, loadChildren }));

    act(() => result.current.expandSiblings("leaf"));
    expect(sortedIds(result.current.expanded)).toEqual(["lazy", "real"]);
    expect(loadChildren.mock.calls.map(([node]) => node.id)).toEqual(["lazy"]);
    expect([...result.current.loading]).toEqual(["lazy"]);
  });

  it("7h · with NO `loadChildren`, `expandSiblings()` leaves an unloaded sibling closed", () => {
    // Nothing will ever arrive, so opening it would be the `aria-expanded`-over-nothing lie again.
    const nodes: TreeNode<"lazy" | "real" | "kid" | "leaf">[] = [
      { id: "leaf", label: "Leaf" },
      { id: "lazy", label: "Not fetched", hasChildren: true },
      { id: "real", label: "Fetched", children: [{ id: "kid", label: "Kid" }] },
    ];
    const { result } = renderHook(() => useTree({ nodes }));
    act(() => result.current.expandSiblings("leaf"));
    expect([...result.current.expanded]).toEqual(["real"]);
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

/* ─────────────────────────────────────────────────────────── selection + cascade */

/* A deeper fixture, because the cascade's whole point is what happens across LEVELS. */
const PERMS = [
  {
    id: "billing",
    label: "Billing",
    children: [
      {
        id: "invoices",
        label: "Invoices",
        children: [
          { id: "invoices.read", label: "Read" },
          { id: "invoices.write", label: "Write" },
        ],
      },
      { id: "plans", label: "Plans" },
    ],
  },
  { id: "people", label: "People", children: [{ id: "people.read", label: "Read" }] },
  { id: "audit", label: "Audit", hasChildren: true },
] as const satisfies readonly TreeNode<string>[];

type PermId = "billing" | "invoices" | "invoices.read" | "invoices.write" | "plans" | "people" | "people.read" | "audit";

function perms(overrides: Partial<UseTreeOptions<PermId>> = {}) {
  return renderHook(() =>
    useTree<PermId>({
      nodes: PERMS as readonly TreeNode<PermId>[],
      selection: "multiple",
      checkboxes: true,
      defaultExpanded: ["billing", "invoices", "people"],
      ...overrides,
    })
  );
}

describe("useTree — the cascade", () => {
  it("1 · a node whose ANCESTOR is selected reports `checked`", () => {
    const { result } = perms({ defaultSelected: ["billing"] });
    expect(result.current.checkedState("invoices")).toBe("checked");
    expect(result.current.checkedState("invoices.read")).toBe("checked");
    expect(result.current.checkedState("people")).toBe("unchecked");
  });

  it("2 · a branch with SOME loaded descendants checked reports `mixed`", () => {
    const { result } = perms({ defaultSelected: ["invoices.read"] });
    expect(result.current.checkedState("invoices")).toBe("mixed");
    expect(result.current.checkedState("billing")).toBe("mixed");
    expect(result.current.checkedState("invoices.write")).toBe("unchecked");
  });

  it("3 · a branch whose only descendants are UNLOADED reports `unchecked`", () => {
    const { result } = perms();
    // `audit` is `hasChildren: true` with nothing fetched — there is nothing to be partial about.
    expect(result.current.checkedState("audit")).toBe("unchecked");
  });

  it("4 · checking a branch REMOVES redundant descendant ids", () => {
    const { result } = perms({ defaultSelected: ["invoices.read", "invoices.write"] });
    act(() => result.current.toggleSelected("billing"));
    // Only the branch claim survives — otherwise the set grows without bound across sessions.
    expect(sortedIds(result.current.selected)).toEqual(["billing"]);
    expect(result.current.checkedState("invoices.read")).toBe("checked");
  });

  it("5 · unchecking an INHERITED node explodes the ancestor into the path siblings", () => {
    const { result } = perms({ defaultSelected: ["billing"] });
    act(() => result.current.toggleSelected("invoices.read"));

    // `billing`'s claim is broken up: everything it implied stays checked EXCEPT the one we unchecked.
    expect(sortedIds(result.current.selected)).toEqual(["invoices.write", "plans"]);
    expect(result.current.checkedState("invoices.read")).toBe("unchecked");
    expect(result.current.checkedState("invoices.write")).toBe("checked");
    expect(result.current.checkedState("plans")).toBe("checked");
    expect(result.current.checkedState("billing")).toBe("mixed");
  });

  it("6 · checking every child does NOT auto-add the parent", () => {
    const { result } = perms({ defaultSelected: ["invoices.read"] });
    act(() => result.current.toggleSelected("invoices.write"));
    // An explicit leaf selection must not silently become a subtree CLAIM — a claim would swallow
    // children added later.
    expect(sortedIds(result.current.selected)).toEqual(["invoices.read", "invoices.write"]);
    expect(result.current.selected.has("invoices")).toBe(false);
  });

  it("7 · …but `checkedState(parent)` still reports it, so the display is right", () => {
    const { result } = perms({ defaultSelected: ["invoices.read", "invoices.write"] });
    // Every loaded child is checked, so the branch reads as partial-or-full via step 3 — `mixed`,
    // because the stored set says nothing about the branch itself.
    expect(result.current.checkedState("invoices")).toBe("mixed");
  });

  it("8 · a branch checked BEFORE its children load reports them checked on arrival", () => {
    // The payoff of storing the branch id: no fetch-on-click, and children inherit for free.
    const before: readonly TreeNode<PermId>[] = [{ id: "audit", label: "Audit", hasChildren: true }];
    const after: readonly TreeNode<PermId>[] = [{ id: "audit", label: "Audit", children: [{ id: "people.read", label: "Arrived" }] }];
    const { result, rerender } = renderHook(
      (props: { nodes: readonly TreeNode<PermId>[] }) =>
        useTree<PermId>({ nodes: props.nodes, selection: "multiple", checkboxes: true, defaultSelected: ["audit"] }),
      { initialProps: { nodes: before } }
    );

    expect(result.current.checkedState("audit")).toBe("checked");
    rerender({ nodes: after });
    expect(result.current.checkedState("people.read")).toBe("checked");
    // …and the stored set never grew: it is still the one branch claim.
    expect(sortedIds(result.current.selected)).toEqual(["audit"]);
  });

  it("9 · `checkedLeaves` ignores unloaded subtrees, and holds LEAVES only", () => {
    const { result } = perms({ defaultSelected: ["billing", "audit"] });
    // `audit`'s children have not arrived, so they contribute nothing — which is why a form submits
    // `selected` (the claims) and not this.
    expect(sortedIds(result.current.checkedLeaves)).toEqual(["invoices.read", "invoices.write", "plans"]);
    expect(sortedIds(result.current.selected)).toEqual(["audit", "billing"]);
  });

  it("10 · `checkboxes: false` never yields `mixed`", () => {
    const { result } = perms({ checkboxes: false, defaultSelected: ["invoices.read"] });
    expect(result.current.checkedState("invoices")).toBe("unchecked");
    expect(result.current.checkedState("billing")).toBe("unchecked");
    // …and there is no inheritance either.
    const inherited = perms({ checkboxes: false, defaultSelected: ["billing"] });
    expect(inherited.result.current.checkedState("invoices")).toBe("unchecked");
  });

  it("13 · `checkboxes: true` under `single` is inert — no cascade, no `mixed`", () => {
    const { result } = perms({ selection: "single", defaultSelected: ["billing"] });
    expect(result.current.checkedState("invoices")).toBe("unchecked");
    act(() => result.current.toggleSelected("plans"));
    expect(sortedIds(result.current.selected)).toEqual(["plans"]);
  });
});

describe("useTree — selection modes", () => {
  it("11 · `single` replaces, and re-selecting the same node is a no-op", () => {
    const onSelectedChange = vi.fn();
    const { result } = perms({ selection: "single", checkboxes: false, onSelectedChange });
    act(() => result.current.toggleSelected("plans"));
    act(() => result.current.toggleSelected("people"));
    expect(sortedIds(result.current.selected)).toEqual(["people"]);

    // Not a toggle: deselecting on a re-click would fight "a second click activates".
    act(() => result.current.toggleSelected("people"));
    expect(sortedIds(result.current.selected)).toEqual(["people"]);
    expect(onSelectedChange).toHaveBeenCalledTimes(2);
  });

  it("12 · `none` makes `toggleSelected` a no-op", () => {
    const onSelectedChange = vi.fn();
    const { result } = perms({ selection: "none", onSelectedChange });
    act(() => result.current.toggleSelected("plans"));
    expect(result.current.selected.size).toBe(0);
    expect(result.current.checkedLeaves.size).toBe(0);
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it("`multiple` without checkboxes: plain REPLACES, additive toggles", () => {
    const { result } = perms({ checkboxes: false });
    act(() => result.current.toggleSelected("plans"));
    act(() => result.current.toggleSelected("people"));
    // A plain click is a replace, not an add — ctrl/⌘ is what accumulates.
    expect(sortedIds(result.current.selected)).toEqual(["people"]);

    act(() => result.current.toggleSelected("plans", { additive: true }));
    expect(sortedIds(result.current.selected)).toEqual(["people", "plans"]);
    act(() => result.current.toggleSelected("plans", { additive: true }));
    expect(sortedIds(result.current.selected)).toEqual(["people"]);
  });

  it("14 · controlled `selected` never self-mutates", () => {
    const onSelectedChange = vi.fn();
    const { result } = perms({ selected: ["plans"], onSelectedChange });
    act(() => result.current.toggleSelected("people"));
    expect(sortedIds(result.current.selected)).toEqual(["plans"]);
    expect(onSelectedChange).toHaveBeenCalledTimes(1);
  });

  it("15 · selecting a DISABLED node is refused", () => {
    const nodes: TreeNode<"on" | "off">[] = [
      { id: "on", label: "On" },
      { id: "off", label: "Off", disabled: true },
    ];
    const { result } = renderHook(() => useTree({ nodes, selection: "multiple" }));
    act(() => result.current.toggleSelected("off"));
    expect(result.current.selected.size).toBe(0);

    // …and a range never picks one up either.
    act(() => result.current.toggleSelected("on"));
    act(() => result.current.toggleSelected("off", { range: true }));
    expect(sortedIds(result.current.selected)).toEqual(["on"]);
  });

  it("16 · a shift-range spans VISIBLE order, not source order", () => {
    const { result } = perms({ checkboxes: false, defaultExpanded: ["billing"] });
    // Visible: billing, invoices, plans, people, audit — `invoices` is COLLAPSED, so its children are
    // not in the range even though they sit between them in the source.
    act(() => result.current.toggleSelected("invoices"));
    act(() => result.current.toggleSelected("people", { range: true }));
    expect(sortedIds(result.current.selected)).toEqual(["invoices", "people", "plans"]);
  });

  it("`clearSelected` empties the set and resets the range anchor", () => {
    const { result } = perms({ checkboxes: false });
    act(() => result.current.toggleSelected("plans"));
    act(() => result.current.clearSelected());
    expect(result.current.selected.size).toBe(0);

    // With no anchor a `range` toggle falls back to selecting just the one node.
    act(() => result.current.toggleSelected("people", { range: true }));
    expect(sortedIds(result.current.selected)).toEqual(["people"]);
  });
});

/* ────────────────────────────────────────────────────────────────── async children */

/** A promise whose settlement the test controls — the only way to observe the in-flight state. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- `Promise.withResolvers` needs ES2024; the lib target is ES2021 (same bound as `toSorted`)
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  // Swallow here so a deliberate rejection is never an unhandled one; the tests assert on `failed`.
  void promise.catch(() => {});
  return { promise, resolve, reject };
}

type LazyId = "root" | "leaf" | "loaded" | "kid" | "empty" | "second" | "arrived";

const LAZY: readonly TreeNode<LazyId>[] = [
  { id: "root", label: "Unfetched", hasChildren: true },
  { id: "second", label: "Also unfetched", hasChildren: true },
  { id: "loaded", label: "Fetched", children: [{ id: "kid", label: "Kid" }] },
  { id: "empty", label: "Empty", children: [] },
  { id: "leaf", label: "Leaf" },
];

/** Await a promise that is expected to REJECT, without reintroducing a bare `.catch()` chain. */
async function settled(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch {
    /* the rejection is the point */
  }
}

describe("useTree — async children", () => {
  it("1 · the first expand of an unfetched branch calls `loadChildren` exactly once", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    // The parameter is declared so `mock.calls` is typed — a bare `() => d.promise` gives an empty
    // tuple and the assertion below cannot be written at all.
    const loadChildren = vi.fn((_node: TreeNode<LazyId>) => d.promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("root"));
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(loadChildren.mock.calls[0]![0]).toMatchObject({ id: "root" });
  });

  it("2 · collapse + re-expand does NOT refetch", async () => {
    const loadChildren = vi.fn(() => deferred<readonly TreeNode<LazyId>[]>().promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("root"));
    act(() => result.current.collapse("root"));
    act(() => result.current.expand("root"));
    // "Attempted", not "in flight" — tracking only the latter refetches on every reopen.
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it("3 · `loading` holds the id while in flight, and drops it on settle", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren: () => d.promise }));

    act(() => result.current.expand("root"));
    expect([...result.current.loading]).toEqual(["root"]);

    await act(async () => {
      d.resolve([{ id: "arrived", label: "Arrived" }]);
      await d.promise;
    });
    expect(result.current.loading.size).toBe(0);
  });

  it("4 · a resolve reports through `onChildrenLoaded` and does NOT mutate `nodes`", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    const onChildrenLoaded = vi.fn();
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren: () => d.promise, onChildrenLoaded }));

    act(() => result.current.expand("root"));
    const arrived: readonly TreeNode<LazyId>[] = [{ id: "arrived", label: "Arrived" }];
    await act(async () => {
      d.resolve(arrived);
      await d.promise;
    });

    expect(onChildrenLoaded).toHaveBeenCalledWith("root", arrived);
    // The caller owns the data. A hook-held shadow tree would be a second source of truth.
    expect(result.current.nodes).toBe(LAZY);
    expect(result.current.nodeById("root")!.children).toBeUndefined();
  });

  it("5 · a reject moves the id to `failed`, not `loading`", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren: () => d.promise }));

    act(() => result.current.expand("root"));
    await act(async () => {
      d.reject(new Error("boom"));
      await settled(d.promise);
    });

    expect([...result.current.failed]).toEqual(["root"]);
    expect(result.current.loading.size).toBe(0);
  });

  it("6 · `retryLoad` refetches, and a second failure returns to `failed`", async () => {
    let current = deferred<readonly TreeNode<LazyId>[]>();
    const loadChildren = vi.fn(() => current.promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("root"));
    await act(async () => {
      current.reject(new Error("first"));
      await settled(current.promise);
    });
    expect([...result.current.failed]).toEqual(["root"]);

    current = deferred<readonly TreeNode<LazyId>[]>();
    act(() => result.current.retryLoad("root"));
    expect(loadChildren).toHaveBeenCalledTimes(2);
    // Retrying clears the failure while the new attempt is in flight.
    expect(result.current.failed.size).toBe(0);
    expect([...result.current.loading]).toEqual(["root"]);

    await act(async () => {
      current.reject(new Error("second"));
      await settled(current.promise);
    });
    expect([...result.current.failed]).toEqual(["root"]);
  });

  it("6b · re-expanding a FAILED branch does not silently refetch — retry is the only way back", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    const loadChildren = vi.fn(() => d.promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("root"));
    await act(async () => {
      d.reject(new Error("boom"));
      await settled(d.promise);
    });

    act(() => result.current.collapse("root"));
    act(() => result.current.expand("root"));
    // A user who reopened a broken folder must not spend a request they did not ask for.
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect([...result.current.failed]).toEqual(["root"]);
  });

  it("7 · a STALE resolve superseded by `retryLoad` is ignored", async () => {
    const first = deferred<readonly TreeNode<LazyId>[]>();
    const second = deferred<readonly TreeNode<LazyId>[]>();
    let call = 0;
    const onChildrenLoaded = vi.fn();
    const { result } = renderHook(() =>
      useTree<LazyId>({
        nodes: LAZY,
        loadChildren: () => (call++ === 0 ? first : second).promise,
        onChildrenLoaded,
      })
    );

    act(() => result.current.expand("root"));
    act(() => result.current.retryLoad("root"));

    await act(async () => {
      first.resolve([{ id: "arrived", label: "Stale" }]);
      await first.promise;
    });
    // The older answer must not overwrite the newer attempt.
    expect(onChildrenLoaded).not.toHaveBeenCalled();

    await act(async () => {
      second.resolve([{ id: "arrived", label: "Fresh" }]);
      await second.promise;
    });
    expect(onChildrenLoaded).toHaveBeenCalledOnce();
    expect(onChildrenLoaded.mock.calls[0]![1][0].label).toBe("Fresh");
  });

  it("8 · a resolve for an id no longer in `nodes` is ignored", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    const onChildrenLoaded = vi.fn();
    const { result, rerender } = renderHook(
      (props: { nodes: readonly TreeNode<LazyId>[] }) => useTree<LazyId>({ nodes: props.nodes, loadChildren: () => d.promise, onChildrenLoaded }),
      { initialProps: { nodes: LAZY } }
    );

    act(() => result.current.expand("root"));
    rerender({ nodes: LAZY.filter((n) => n.id !== "root") });

    await act(async () => {
      d.resolve([{ id: "arrived", label: "Arrived" }]);
      await d.promise;
    });
    expect(onChildrenLoaded).not.toHaveBeenCalled();
  });

  it("9 · a settle AFTER UNMOUNT does not set state", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    const onChildrenLoaded = vi.fn();
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { result, unmount } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren: () => d.promise, onChildrenLoaded }));
      act(() => result.current.expand("root"));
      unmount();

      await act(async () => {
        d.resolve([{ id: "arrived", label: "Arrived" }]);
        await d.promise;
      });
      expect(onChildrenLoaded).not.toHaveBeenCalled();
      // …and specifically no React "setState on an unmounted component" complaint.
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("10 · a branch checked BEFORE its load reports the arrived children checked", async () => {
    const d = deferred<readonly TreeNode<LazyId>[]>();
    const { result, rerender } = renderHook(
      (props: { nodes: readonly TreeNode<LazyId>[] }) =>
        useTree<LazyId>({
          nodes: props.nodes,
          selection: "multiple",
          checkboxes: true,
          defaultSelected: ["root"],
          loadChildren: () => d.promise,
        }),
      { initialProps: { nodes: LAZY } }
    );

    act(() => result.current.expand("root"));
    // The caller merges — which is what the hook asks of them.
    rerender({ nodes: attachChildren(LAZY, "root", [{ id: "arrived", label: "Arrived" }]) as readonly TreeNode<LazyId>[] });

    expect(result.current.checkedState("arrived")).toBe("checked");
    // …and the stored set never grew: still the single branch claim.
    expect([...result.current.selected]).toEqual(["root"]);
  });

  it("11 · `expandAll()` FETCHES every unfetched branch, once, in ONE commit", async () => {
    /* The reversal, asserted: this used to fire zero fetches and open only what was already loaded,
     * which on an all-unfetched tree made the button do literally nothing. It now fans out — one
     * request per unfetched branch on screen — and that is the accepted cost. */
    const loadChildren = vi.fn((_node: TreeNode<LazyId>) => deferred<readonly TreeNode<LazyId>[]>().promise);
    const onExpandedChange = vi.fn();
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren, onExpandedChange }));

    act(() => result.current.expandAll());
    // `root` and `second` are the two unfetched branches; `loaded`/`empty` have children already and
    // `leaf` is not a branch at all.
    expect(sortedIds(loadChildren.mock.calls.map(([node]) => node.id))).toEqual(["root", "second"]);
    // Both open onto their own skeleton, and the whole press is still ONE callback.
    expect(sortedIds(result.current.expanded)).toEqual(["empty", "loaded", "root", "second"]);
    expect(sortedIds(result.current.loading)).toEqual(["root", "second"]);
    expect(onExpandedChange).toHaveBeenCalledTimes(1);

    // A second press must not re-spend the requests: the in-flight attempts gate them.
    act(() => result.current.expandAll());
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  it("11e · with NO `loadChildren`, `expandAll()` leaves unfetched branches closed", () => {
    // Nothing will ever arrive, so opening one would report `aria-expanded` over a group that does not
    // exist — the lie the fetching version avoids by opening onto a skeleton instead.
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY }));
    act(() => result.current.expandAll());
    expect(sortedIds(result.current.expanded)).toEqual(["empty", "loaded"]);
  });

  it("11f · `expandAll()` OPENS a failed branch but never retries it", async () => {
    const failing = deferred<readonly TreeNode<LazyId>[]>();
    const loadChildren = vi.fn((_node: TreeNode<LazyId>) => failing.promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("root"));
    failing.reject(new Error("Network error"));
    await act(async () => settled(failing.promise));
    act(() => result.current.collapse("root"));
    expect(result.current.failed.has("root")).toBe(true);

    act(() => result.current.expandAll());
    // Open, so the "Couldn't load / Retry" row is what the user sees…
    expect(result.current.expanded.has("root")).toBe(true);
    // …but the request is NOT re-spent: `retryLoad` stays the only way back from a failure. The one
    // extra call is `second`, which had never been attempted.
    expect(sortedIds(loadChildren.mock.calls.map(([node]) => node.id))).toEqual(["root", "second"]);
  });

  it("11g · a branch that LOST its children can be fetched again", async () => {
    /* The stale-attempt bug, and it was permanent: the hook logged every id it had ever fired at and
     * refused it forever after, so once `nodes` dropped a loaded branch's children — a data reload, the
     * playground's own Reset — that branch could never load again. It opened onto an empty group for the
     * rest of the session, and no chevron, `expandAll` or reopen could recover it.
     *
     * A SUCCESS is not what blocks a refetch; the loaded `children` are, and they are read from the
     * data. So when they go away, the block goes with them. */
    const first = deferred<readonly TreeNode<LazyId>[]>();
    const loadChildren = vi.fn(() => first.promise);
    const { result, rerender } = renderHook(({ nodes }: { nodes: readonly TreeNode<LazyId>[] }) => useTree<LazyId>({ nodes, loadChildren }), {
      initialProps: { nodes: LAZY },
    });

    act(() => result.current.expand("root"));
    first.resolve([{ id: "arrived", label: "Arrived" }]);
    await act(async () => first.promise);
    expect(loadChildren).toHaveBeenCalledTimes(1);

    // The caller merges…
    const loaded = attachChildren(LAZY, "root", [{ id: "arrived", label: "Arrived" }]) as readonly TreeNode<LazyId>[];
    rerender({ nodes: loaded });
    act(() => result.current.collapse("root"));
    act(() => result.current.expand("root"));
    // …and a reopen still must not refetch, because the children are right there.
    expect(loadChildren).toHaveBeenCalledTimes(1);

    // …then the data reverts to unfetched (Reset). The branch is fetchable again.
    rerender({ nodes: LAZY });
    act(() => result.current.collapse("root"));
    act(() => result.current.expand("root"));
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  it("11b · `expandAll()` never CLOSES an in-flight branch — the skeleton must not vanish", async () => {
    /* The browser bug: `expandAll` built a fresh set of loaded ids and committed THAT, so every
     * open-but-unloaded branch was closed by a button named "expand all". Mid-flight it deleted the
     * skeleton row while `aria-busy` stayed on the row, and the children then landed in a branch the
     * user had opened and never asked to close. */
    const pending = deferred<readonly TreeNode<LazyId>[]>();
    const loadChildren = vi.fn((_node: TreeNode<LazyId>) => pending.promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("root"));
    expect(result.current.loading.has("root")).toBe(true);

    act(() => result.current.expandAll());
    // Still open, still loading — the skeleton it renders must survive the press.
    expect(result.current.expanded.has("root")).toBe(true);
    expect(result.current.loading.has("root")).toBe(true);
    // …and the in-flight request was not duplicated: `second` is the only NEW fetch.
    expect(sortedIds(loadChildren.mock.calls.map(([node]) => node.id))).toEqual(["root", "second"]);
  });

  it("11c · `expandAll()` never CLOSES a FAILED branch — that row holds the only Retry", async () => {
    const failing = deferred<readonly TreeNode<LazyId>[]>();
    const loadChildren = vi.fn(() => failing.promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("root"));
    failing.reject(new Error("Network error"));
    await act(async () => settled(failing.promise));
    expect(result.current.failed.has("root")).toBe(true);

    act(() => result.current.expandAll());
    // The failure row renders only while the branch is OPEN, and `retryLoad` is reachable only from
    // it — closing the branch here deleted the one way back from a failure.
    expect(result.current.expanded.has("root")).toBe(true);
    expect(result.current.failed.has("root")).toBe(true);
  });

  it("11d · a second `expandAll()` that changes nothing fires NO `onExpandedChange`", () => {
    const onExpandedChange = vi.fn();
    const loadChildren = vi.fn(() => deferred<readonly TreeNode<LazyId>[]>().promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren, onExpandedChange }));

    act(() => result.current.expandAll());
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    // Idempotent: a caller persisting the set must not see a write for a keystroke that expanded
    // nothing — and on an all-unloaded tree the FIRST press must not report a change either.
    act(() => result.current.expandAll());
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
  });

  it("12 · `loadChildren` never fires for a node that already has `children`, INCLUDING `[]`", async () => {
    const loadChildren = vi.fn(() => deferred<readonly TreeNode<LazyId>[]>().promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));

    act(() => result.current.expand("loaded"));
    act(() => result.current.expand("empty"));
    act(() => result.current.expand("leaf"));
    // `children: []` is LOADED — an empty branch, not an unfetched one.
    expect(loadChildren).not.toHaveBeenCalled();
  });

  it("13 · two branches loading concurrently do not clobber each other", async () => {
    const a = deferred<readonly TreeNode<LazyId>[]>();
    const b = deferred<readonly TreeNode<LazyId>[]>();
    const onChildrenLoaded = vi.fn();
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren: (node) => (node.id === "root" ? a : b).promise, onChildrenLoaded }));

    act(() => result.current.expand("root"));
    act(() => result.current.expand("second"));
    expect(sortedIds(result.current.loading)).toEqual(["root", "second"]);

    await act(async () => {
      a.resolve([{ id: "arrived", label: "A" }]);
      await a.promise;
    });
    expect([...result.current.loading]).toEqual(["second"]);

    await act(async () => {
      b.resolve([{ id: "arrived", label: "B" }]);
      await b.promise;
    });
    expect(result.current.loading.size).toBe(0);
    expect(onChildrenLoaded).toHaveBeenCalledTimes(2);
  });

  it("14 · `toggleExpanded` fires the fetch too — not just `expand`", async () => {
    // The row's chevron calls `toggleExpanded`, so a fetch wired only to `expand` would never fire
    // from a pointer.
    const loadChildren = vi.fn(() => deferred<readonly TreeNode<LazyId>[]>().promise);
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren }));
    act(() => result.current.toggleExpanded("root"));
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it("settles correctly under StrictMode — the double mount must not latch the unmount guard", async () => {
    /* The regression test for a bug the rest of this file could not see. `mounted` was set `false` in
     * an effect CLEANUP only, and StrictMode mounts → cleans up → mounts: the ref latched `false` on
     * that first cleanup and never returned, so every settle was dropped. A branch spun forever and a
     * failure never reached `failed` — in the playground, which is the one place it is visible, while
     * the whole suite stayed green because nothing here rendered under StrictMode. */
    /* `configure({ reactStrictMode })` and NOT a `<StrictMode>` wrapper: the wrapper renders under
     * StrictMode but React does not double-invoke effects for it here (verified — one "mount"), so a
     * wrapper-based version of this test passes with the bug still in place. The config flag makes
     * testing-library mount the ROOT in strict mode, which does produce mount → cleanup → mount. */
    configure({ reactStrictMode: true });
    try {
      const d = deferred<readonly TreeNode<LazyId>[]>();
      const onChildrenLoaded = vi.fn();
      const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY, loadChildren: () => d.promise, onChildrenLoaded }));

      act(() => result.current.expand("root"));
      expect([...result.current.loading]).toEqual(["root"]);

      await act(async () => {
        d.resolve([{ id: "arrived", label: "Arrived" }]);
        await d.promise;
      });
      expect(result.current.loading.size).toBe(0);
      expect(onChildrenLoaded).toHaveBeenCalledOnce();
    } finally {
      configure({ reactStrictMode: false });
    }
  });

  it("no fetch at all when `loadChildren` is absent", () => {
    const { result } = renderHook(() => useTree<LazyId>({ nodes: LAZY }));
    act(() => result.current.expand("root"));
    expect(result.current.loading.size).toBe(0);
    expect(result.current.failed.size).toBe(0);
  });
});

/* ─────────────────────────────────────────────────────────────────────── filter */

type FilterId = "reports" | "q1" | "q2" | "notes" | "archive" | "old" | "remote" | "rich";

const DOCS: readonly TreeNode<FilterId>[] = [
  {
    id: "reports",
    label: "Reports",
    children: [
      { id: "q1", label: "Q1 summary" },
      { id: "q2", label: "Q2 summary", children: [{ id: "notes", label: "summary notes" }] },
    ],
  },
  { id: "archive", label: "Archive", children: [{ id: "old", label: "old stuff" }] },
  { id: "remote", label: "Remote", hasChildren: true },
  { id: "rich", label: { type: "span" } as unknown as React.ReactNode },
];

function docs(overrides: Partial<UseTreeOptions<FilterId>> = {}) {
  return renderHook((props: Partial<UseTreeOptions<FilterId>>) => useTree<FilterId>({ nodes: DOCS, filterDelay: 0, ...props }), {
    initialProps: overrides,
  });
}

describe("useTree — filter", () => {
  it("1 · a match keeps the node AND its whole ancestor chain", () => {
    const { result } = docs({ filter: "notes" });
    // `notes` is two levels down; both ancestors are kept so the path to it is reachable.
    expect(ids(result)).toEqual(["reports", "q2", "notes", "remote"]);
  });

  it("2 · a non-matching leaf with no matching descendants is dropped", () => {
    const { result } = docs({ filter: "Q1" });
    expect(ids(result)).toEqual(["reports", "q1", "remote"]);
    expect(ids(result)).not.toContain("archive");
  });

  it("3 · `matches` holds only GENUINE matches, never the kept ancestors", () => {
    const { result } = docs({ filter: "notes" });
    expect(sortedIds(result.current.matches)).toEqual(["notes"]);
    // `reports` and `q2` render, and are deliberately NOT marked.
    expect(result.current.matches.has("reports")).toBe(false);
    expect(result.current.matches.has("q2")).toBe(false);
  });

  it("4 · every kept branch renders EXPANDED while filtering, with no `expanded` seed at all", () => {
    const { result } = docs({ filter: "summary" });
    expect(ids(result)).toEqual(["reports", "q1", "q2", "notes", "remote"]);
  });

  it("5 · filtering does NOT mutate `expanded`", () => {
    const onExpandedChange = vi.fn();
    const { result } = docs({ filter: "notes", onExpandedChange });
    expect(result.current.expanded.size).toBe(0);
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it("6 · clearing the query restores the EXACT pre-filter visible list", () => {
    const { result, rerender } = docs({ defaultExpanded: ["archive"] });
    const before = ids(result);
    expect(before).toEqual(["reports", "archive", "old", "remote", "rich"]);

    rerender({ defaultExpanded: ["archive"], filter: "Q1" });
    expect(ids(result)).toEqual(["reports", "q1", "remote"]);

    rerender({ defaultExpanded: ["archive"], filter: "" });
    // Restore is FREE because nothing was written — not because anything was put back.
    expect(ids(result)).toEqual(before);
  });

  it("7 · an UNLOADED branch is kept and unmarked", () => {
    const { result } = docs({ filter: "zzz" });
    // We cannot know whether `remote` matches, so hiding it would claim it does not.
    expect(ids(result)).toEqual(["remote"]);
    expect(result.current.matches.size).toBe(0);
  });

  it("8 · a custom `match` is used instead of the default", () => {
    // Search the ID as well as the label — the documented escape hatch for rich labels.
    const { result } = docs({ filter: "old", match: (node, q) => node.id.includes(q) });
    expect(ids(result)).toEqual(["archive", "old", "remote"]);
  });

  it("9 · a ReactNode label never matches the default `match`", () => {
    const { result } = docs({ filter: "span" });
    // `rich`'s label is JSX. It is neither kept nor marked, and nothing throws.
    expect(ids(result)).toEqual(["remote"]);
  });

  it("10 · `filterDelay: 0` applies synchronously", () => {
    const { result } = docs({ filter: "Q1", filterDelay: 0 });
    expect(result.current.isFiltering).toBe(true);
    expect(result.current.query).toBe("Q1");
  });

  it("11 · the filter does not apply before `filterDelay` elapses, and 12 · `query` is the DEBOUNCED value", async () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook((props: { filter: string }) => useTree<FilterId>({ nodes: DOCS, filter: props.filter, filterDelay: 150 }), {
        initialProps: { filter: "" },
      });
      rerender({ filter: "Q1" });
      // The rows have not moved yet, and `query` still lags — which is what keeps a highlight from
      // marking rows that are about to disappear.
      expect(result.current.isFiltering).toBe(false);
      expect(result.current.query).toBe("");
      expect(ids(result)).toHaveLength(4);

      await act(async () => {
        vi.advanceTimersByTime(150);
      });
      expect(result.current.query).toBe("Q1");
      expect(ids(result)).toEqual(["reports", "q1", "remote"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("12b · CLEARING is never debounced — a Clear button must not feel dead", async () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook((props: { filter: string }) => useTree<FilterId>({ nodes: DOCS, filter: props.filter, filterDelay: 150 }), {
        initialProps: { filter: "Q1" },
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });
      expect(result.current.isFiltering).toBe(true);

      rerender({ filter: "" });
      // Applied at once: there is no request to save and nothing to re-scan.
      expect(result.current.isFiltering).toBe(false);
      expect(ids(result)).toHaveLength(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('13 · `isFiltering` is false for `""` and for whitespace only', () => {
    expect(docs({ filter: "" }).result.current.isFiltering).toBe(false);
    expect(docs({ filter: " ".repeat(3) }).result.current.isFiltering).toBe(false);
  });

  it("14 · `selected` is untouched across a filter/clear cycle", () => {
    const { result, rerender } = docs({ selection: "multiple", defaultSelected: ["old"] });
    rerender({ selection: "multiple", defaultSelected: ["old"], filter: "Q1" });
    // A user narrowing to FIND something is not changing what they picked.
    //
    // Table clears on a filter and a tree does not, and the difference is what the filter DOES to the
    // set. A table's filter REPLACES it — the ids you picked describe rows that may no longer match,
    // which is the whole of its invariant 4 (a page turn and a sort keep the selection there too,
    // because they only re-window and re-order). A tree's filter hides rows from a set that is still
    // entirely present: the node you selected did not stop existing, it stopped being drawn. Restoring
    // the query restores the row with its tick intact, which the second rerender below asserts.
    expect(sortedIds(result.current.selected)).toEqual(["old"]);
    rerender({ selection: "multiple", defaultSelected: ["old"], filter: "" });
    expect(sortedIds(result.current.selected)).toEqual(["old"]);
  });

  it("14b · a shift-range during a filter spans only VISIBLE rows", () => {
    const { result } = docs({ selection: "multiple", filter: "summary" });
    act(() => result.current.toggleSelected("q1"));
    act(() => result.current.toggleSelected("notes", { range: true }));
    // Visible is reports, q1, q2, notes, remote — the range is over that list, not the source.
    expect(sortedIds(result.current.selected)).toEqual(["notes", "q1", "q2"]);
  });

  it("15 · `reorderEnabled` is false while filtering, and true after clearing", () => {
    const { result, rerender } = docs({ reorder: { onMove: () => {} } });
    expect(result.current.reorderEnabled).toBe(true);
    rerender({ reorder: { onMove: () => {} }, filter: "Q1" });
    // Sibling positions in a filtered view are meaningless: "after the 2nd child" is nonsense when
    // children 1, 3 and 4 are hidden.
    expect(result.current.reorderEnabled).toBe(false);
    rerender({ reorder: { onMove: () => {} }, filter: "" });
    expect(result.current.reorderEnabled).toBe(true);
  });

  it("16 · a regex-special query does not throw", () => {
    for (const q of ["a(b", "*", "[", "\\", "?)"]) {
      expect(() => docs({ filter: q })).not.toThrow();
    }
  });

  it("`index` / `siblingCount` count RENDERED siblings, so a filtered level renumbers", () => {
    const { result } = docs({ filter: "Q1" });
    const byId = new Map(result.current.visible.map((v) => [v.node.id, v]));
    // `reports` had two children; only `q1` survives, so it is 0 of 1.
    expect(byId.get("q1")).toMatchObject({ index: 0, siblingCount: 1 });
    // …and at the root `archive` and `rich` are gone, leaving two.
    expect(byId.get("reports")).toMatchObject({ index: 0, siblingCount: 2 });
  });

  it("`expandAll()` is a NO-OP while filtering", () => {
    const onExpandedChange = vi.fn();
    const { result } = docs({ filter: "notes", onExpandedChange });
    act(() => result.current.expandAll());
    // Writing the whole tree into `expanded` would corrupt what clearing restores.
    expect(result.current.expanded.size).toBe(0);
    expect(onExpandedChange).not.toHaveBeenCalled();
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
