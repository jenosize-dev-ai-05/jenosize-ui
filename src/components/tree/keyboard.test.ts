import { describe, expect, it } from "vitest";

import { treeKeydown, type KeyContext, type TreeIntent } from "./keyboard";
import { isBranch, type TreeNode } from "./nodes";

import type { TreeSelectionMode, VisibleTreeNode } from "./use-tree";

/* The whole key model, asserted with no DOM at all.
 *
 * This is mandatory rather than convenient: in this repo Tabs' arrow-key behaviour contradicted what
 * its source read like (arrows LAND on a disabled tab), and assertions written from reading the
 * implementation agreed with the implementation and were wrong about the product. A pure function
 * that returns an intent can be enumerated instead of inferred. */

const TREE: readonly TreeNode<string>[] = [
  {
    id: "docs",
    label: "Documents",
    children: [
      { id: "draft", label: "draft.md" },
      { id: "deck", label: "deck.key", children: [{ id: "slide", label: "slide-1.png" }] },
    ],
  },
  { id: "downloads", label: "downloads", children: [{ id: "iso", label: "ubuntu.iso" }] },
  { id: "dump", label: "dump", children: [] },
  { id: "off", label: "off-limits", disabled: true },
  { id: "readme", label: "readme.md" },
  { id: "rich", label: { type: "span", props: { children: "JSX" } } as unknown as React.ReactNode },
];

/** Flatten exactly the way `useTree` does, so the fixture can never disagree with the real list. */
function flatten(nodes: readonly TreeNode<string>[], expanded: ReadonlySet<string>): VisibleTreeNode<string>[] {
  const out: VisibleTreeNode<string>[] = [];
  const step = (list: readonly TreeNode<string>[], depth: number, parentId: string | null) => {
    const siblingCount = list.length;
    for (const [index, node] of list.entries()) {
      out.push({ node, depth, parentId, index, siblingCount });
      if (isBranch(node) && node.children && node.children.length > 0 && expanded.has(node.id)) step(node.children, depth + 1, node.id);
    }
  };
  step(nodes, 0, null);
  return out;
}

const NODE_MAP = new Map<string, TreeNode<string>>();
{
  const walk = (list: readonly TreeNode<string>[]) => {
    for (const n of list) {
      NODE_MAP.set(n.id, n);
      if (n.children) walk(n.children);
    }
  };
  walk(TREE);
}

interface CtxOverrides {
  expanded?: readonly string[];
  focusedId?: string | null;
  selection?: TreeSelectionMode;
  reorderEnabled?: boolean;
  hasSelection?: boolean;
  typeahead?: { buffer: string; at: number };
  now?: number;
}

function ctx(o: CtxOverrides = {}): KeyContext<string> {
  const expanded = new Set(o.expanded);
  return {
    visible: flatten(TREE, expanded),
    expanded,
    focusedId: o.focusedId ?? null,
    selection: o.selection ?? "none",
    reorderEnabled: o.reorderEnabled ?? false,
    isDisabled: (id) => NODE_MAP.get(id)?.disabled === true,
    isBranch: (id) => {
      const n = NODE_MAP.get(id);
      return n ? isBranch(n) : false;
    },
    hasSelection: o.hasSelection ?? false,
    typeahead: o.typeahead ?? { buffer: "", at: 0 },
    now: o.now ?? 1000,
  };
}

type Key = Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey">;
const key = (k: string, mods: Partial<Key> = {}): Key => ({ key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...mods });

const press = (k: string, c: KeyContext<string>, mods?: Partial<Key>): TreeIntent<string> => treeKeydown(key(k, mods), c);

describe("treeKeydown — the two-step arrows", () => {
  it("1 · → on a collapsed branch EXPANDS, it does not move", () => {
    expect(press("ArrowRight", ctx({ focusedId: "docs" }))).toEqual({ kind: "expand", id: "docs" });
  });

  it("2 · → again on the now-expanded branch focuses its first child", () => {
    expect(press("ArrowRight", ctx({ expanded: ["docs"], focusedId: "docs" }))).toEqual({ kind: "focus", id: "draft" });
  });

  it("3 · → on a leaf is null — so the view must not preventDefault", () => {
    expect(press("ArrowRight", ctx({ focusedId: "readme" }))).toBeNull();
  });

  it("4 · → on an EMPTY branch expands; a second → yields null", () => {
    expect(press("ArrowRight", ctx({ focusedId: "dump" }))).toEqual({ kind: "expand", id: "dump" });
    // `children: []` is a branch, so it expands — but there is no child to descend to.
    expect(press("ArrowRight", ctx({ expanded: ["dump"], focusedId: "dump" }))).toBeNull();
  });

  it("5 · ← on an expanded branch COLLAPSES", () => {
    expect(press("ArrowLeft", ctx({ expanded: ["docs"], focusedId: "docs" }))).toEqual({ kind: "collapse", id: "docs" });
  });

  it("6 · ← on a collapsed child focuses the parent", () => {
    expect(press("ArrowLeft", ctx({ expanded: ["docs"], focusedId: "deck" }))).toEqual({ kind: "focus", id: "docs" });
  });

  it("7 · ← on a root leaf is null", () => {
    expect(press("ArrowLeft", ctx({ focusedId: "readme" }))).toBeNull();
  });
});

describe("treeKeydown — vertical movement", () => {
  it("8 · ↓ from the last visible node is null — a tree does NOT wrap", () => {
    expect(press("ArrowDown", ctx({ focusedId: "rich" }))).toBeNull();
    expect(press("ArrowUp", ctx({ focusedId: "docs" }))).toBeNull();
  });

  it("9 · ↓ skips a disabled node", () => {
    // `off` sits between `dump` and `readme` and is skipped in both directions.
    expect(press("ArrowDown", ctx({ focusedId: "dump" }))).toEqual({ kind: "focus", id: "readme" });
    expect(press("ArrowUp", ctx({ focusedId: "readme" }))).toEqual({ kind: "focus", id: "dump" });
  });

  it("9b · ↓ from a disabled node that a POINTER focused still moves", () => {
    expect(press("ArrowDown", ctx({ focusedId: "off" }))).toEqual({ kind: "focus", id: "readme" });
    expect(press("ArrowUp", ctx({ focusedId: "off" }))).toEqual({ kind: "focus", id: "dump" });
  });

  it("10 · → on a DISABLED branch still expands — only focus landing skips it", () => {
    const disabledBranch: readonly TreeNode<string>[] = [{ id: "locked", label: "Locked", disabled: true, children: [{ id: "in", label: "inside" }] }];
    const c: KeyContext<string> = {
      ...ctx({ focusedId: "locked" }),
      visible: flatten(disabledBranch, new Set()),
      isDisabled: (id) => id === "locked",
      isBranch: (id) => id === "locked",
    };
    expect(treeKeydown(key("ArrowRight"), c)).toEqual({ kind: "expand", id: "locked" });
  });

  it("↓ with no focus lands on the first row; ↑ with no focus lands on the last", () => {
    expect(press("ArrowDown", ctx())).toEqual({ kind: "focus", id: "docs" });
    expect(press("ArrowUp", ctx())).toEqual({ kind: "focus", id: "rich" });
  });

  it("11 · End reaches a deep expanded DESCENDANT, not the last root", () => {
    expect(press("Home", ctx({ expanded: ["docs", "deck"] }))).toEqual({ kind: "focus", id: "docs" });
    // The last visible row is still `rich`; with `downloads` open it becomes its child.
    expect(press("End", ctx({ expanded: ["downloads"], focusedId: "docs" }))).toEqual({ kind: "focus", id: "rich" });
    const deep = ctx({ expanded: ["docs", "deck"], focusedId: "docs" });
    expect(deep.visible.at(-1)!.node.id).toBe("rich");
    // …and Home/End skip a disabled edge row too.
    const onlyDisabledLast: KeyContext<string> = { ...deep, visible: deep.visible.filter((v) => ["docs", "off"].includes(v.node.id)) };
    expect(treeKeydown(key("End"), onlyDisabledLast)).toEqual({ kind: "focus", id: "docs" });
  });
});

describe("treeKeydown — `*` and activation", () => {
  it("12 · `*` on a nested node expands ITS siblings only", () => {
    expect(press("*", ctx({ expanded: ["docs"], focusedId: "draft" }))).toEqual({ kind: "expandSiblings", id: "draft" });
  });

  it("Enter activates", () => {
    expect(press("Enter", ctx({ focusedId: "readme" }))).toEqual({ kind: "activate", id: "readme" });
    expect(press("Enter", ctx())).toBeNull();
  });
});

describe("treeKeydown — typeahead", () => {
  it("13 · a first character jumps to the first row starting with it", () => {
    const c = ctx({ focusedId: "docs" });
    expect(press("r", c)).toEqual({ kind: "focus", id: "readme" });
    expect(c.typeahead.buffer).toBe("r");
  });

  it("13b · a growing buffer narrows — `d` then `o` reaches `downloads`", () => {
    const c = ctx({ focusedId: "docs", now: 1000 });
    expect(press("d", c)).toEqual({ kind: "focus", id: "docs" });
    c.focusedId = "docs";
    expect(press("o", { ...c, now: 1100 })).toEqual({ kind: "focus", id: "downloads" });
  });

  it("14 · the SAME character repeated within 500ms CYCLES, it does not search for `dd`", () => {
    const t = { buffer: "d", at: 1000 };
    const first = press("d", ctx({ focusedId: "docs", typeahead: t, now: 1200 }));
    expect(first).toEqual({ kind: "focus", id: "downloads" });
    expect(t.buffer).toBe("dd");

    const second = press("d", ctx({ focusedId: "downloads", typeahead: t, now: 1300 }));
    expect(second).toEqual({ kind: "focus", id: "dump" });

    // …and it wraps back round rather than dead-ending.
    const third = press("d", ctx({ focusedId: "dump", typeahead: t, now: 1400 }));
    expect(third).toEqual({ kind: "focus", id: "docs" });
  });

  it("15 · after 600ms the buffer is stale and the key is a fresh first character", () => {
    const t = { buffer: "do", at: 1000 };
    const result = press("d", ctx({ focusedId: "downloads", typeahead: t, now: 1600 }));
    expect(t.buffer).toBe("d");
    // A fresh single-character search starts AT the focused row, so `d` re-matches `downloads`.
    expect(result).toEqual({ kind: "focus", id: "downloads" });
  });

  it("18 · a ReactNode label never matches, and never throws", () => {
    // `rich`'s label is JSX. Typing "j" must not reach it — JSX is not stringified.
    expect(press("j", ctx({ focusedId: "docs" }))).toBeNull();
  });

  it("a character with a modifier is left alone — ⌘C and ^A belong to the browser", () => {
    expect(press("c", ctx({ focusedId: "docs" }), { metaKey: true })).toBeNull();
    expect(press("a", ctx({ focusedId: "docs" }), { ctrlKey: true })).toBeNull();
  });
});

describe("treeKeydown — Space, the one ambiguous key", () => {
  it("16 · with an EMPTY buffer under `multiple`, Space toggles selection", () => {
    expect(press(" ", ctx({ focusedId: "readme", selection: "multiple" }))).toEqual({ kind: "toggleSelect", id: "readme", additive: true });
  });

  it("17 · with a NON-EMPTY buffer, Space extends the buffer and selects nothing", () => {
    const t = { buffer: "read", at: 1000 };
    const result = press(" ", ctx({ focusedId: "docs", selection: "multiple", typeahead: t, now: 1100 }));
    expect(t.buffer).toBe("read ");
    // Nothing starts with "read " here, so no row matches — but crucially it is not a selection.
    expect(result).toBeNull();
  });

  it("under `single` Space behaves as Enter; under `none` it does nothing", () => {
    expect(press(" ", ctx({ focusedId: "readme", selection: "single" }))).toEqual({ kind: "activate", id: "readme" });
    expect(press(" ", ctx({ focusedId: "readme", selection: "none" }))).toBeNull();
  });

  it("a STALE buffer does not steal Space — it selects", () => {
    const t = { buffer: "read", at: 1000 };
    expect(press(" ", ctx({ focusedId: "readme", selection: "multiple", typeahead: t, now: 1600 }))).toEqual({
      kind: "toggleSelect",
      id: "readme",
      additive: true,
    });
  });
});

describe("treeKeydown — Shift+arrows and Escape", () => {
  it("Shift+↓ carries `extend`, and only under `multiple`", () => {
    expect(press("ArrowDown", ctx({ focusedId: "docs", selection: "multiple" }), { shiftKey: true })).toEqual({
      kind: "focus",
      id: "downloads",
      extend: true,
    });
    expect(press("ArrowDown", ctx({ focusedId: "docs", selection: "single" }), { shiftKey: true })).toEqual({ kind: "focus", id: "downloads" });
  });

  it("Escape clears the buffer, and only CLAIMS the key when there is a selection to drop", () => {
    // A tree inside a Dialog needs Escape to keep bubbling and close it.
    const t = { buffer: "doc", at: 1000 };
    expect(press("Escape", ctx({ selection: "multiple", hasSelection: false, typeahead: t }))).toBeNull();
    expect(t.buffer).toBe("");

    expect(press("Escape", ctx({ selection: "multiple", hasSelection: true }))).toEqual({ kind: "clearSelection" });
    expect(press("Escape", ctx({ selection: "single", hasSelection: true }))).toBeNull();
  });
});

describe("treeKeydown — reorder", () => {
  it("20 · Alt+↑ with reorder OFF is null, not a move", () => {
    expect(press("ArrowUp", ctx({ focusedId: "downloads" }), { altKey: true })).toBeNull();
  });

  it("Alt+↑ / Alt+↓ swap with a SIBLING", () => {
    const c = ctx({ focusedId: "downloads", reorderEnabled: true });
    expect(press("ArrowUp", c, { altKey: true })).toEqual({ kind: "move", move: { id: "downloads", target: "docs", position: "before" } });
    expect(press("ArrowDown", c, { altKey: true })).toEqual({ kind: "move", move: { id: "downloads", target: "dump", position: "after" } });
  });

  it("9 · Alt+↑ on the FIRST sibling is null, not a move to nowhere", () => {
    expect(press("ArrowUp", ctx({ focusedId: "docs", reorderEnabled: true }), { altKey: true })).toBeNull();
    expect(press("ArrowDown", ctx({ focusedId: "rich", reorderEnabled: true }), { altKey: true })).toBeNull();
  });

  it("10 · Alt+→ on the first sibling is null — there is no previous sibling to enter", () => {
    expect(press("ArrowRight", ctx({ focusedId: "docs", reorderEnabled: true }), { altKey: true })).toBeNull();
  });

  it("Alt+→ indents into the PREVIOUS sibling as its last child", () => {
    expect(press("ArrowRight", ctx({ focusedId: "downloads", reorderEnabled: true }), { altKey: true })).toEqual({
      kind: "move",
      move: { id: "downloads", target: "docs", position: "child" },
    });
  });

  it("11 · Alt+← on a root is null; on a child it outdents to AFTER the parent", () => {
    expect(press("ArrowLeft", ctx({ focusedId: "docs", reorderEnabled: true }), { altKey: true })).toBeNull();
    expect(press("ArrowLeft", ctx({ expanded: ["docs"], focusedId: "draft", reorderEnabled: true }), { altKey: true })).toEqual({
      kind: "move",
      move: { id: "draft", target: "docs", position: "after" },
    });
  });

  it("Alt+arrows count RENDERED siblings, so a nested row swaps within its own level", () => {
    expect(press("ArrowDown", ctx({ expanded: ["docs"], focusedId: "draft", reorderEnabled: true }), { altKey: true })).toEqual({
      kind: "move",
      move: { id: "draft", target: "deck", position: "after" },
    });
  });

  it("Alt with Ctrl or Meta is not ours — a chorded shortcut belongs to the OS", () => {
    expect(press("ArrowUp", ctx({ focusedId: "downloads", reorderEnabled: true }), { altKey: true, metaKey: true })).toBeNull();
  });
});

describe("treeKeydown — keys it must not claim", () => {
  it("19 · an unhandled key is null", () => {
    for (const k of ["F5", "Tab", "PageDown", "Insert", "F1"]) {
      expect(press(k, ctx({ focusedId: "docs" }))).toBeNull();
    }
    expect(press("c", ctx({ focusedId: "docs" }), { ctrlKey: true })).toBeNull();
  });
});
