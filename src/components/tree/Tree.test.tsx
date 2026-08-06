import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { attachChildren } from "./nodes";
import { Tree } from "./Tree";
import { useTree } from "./use-tree";

import type { TreeMove, TreeNode } from "./nodes";
import type { TreeProps } from "./Tree";
import type { UseTreeOptions } from "./use-tree";

const NODES: readonly TreeNode<string>[] = [
  {
    id: "docs",
    label: "Documents",
    children: [
      { id: "spec", label: "spec.md" },
      { id: "notes", label: "Notes", children: [{ id: "deep", label: "deep.md" }] },
    ],
  },
  { id: "empty", label: "Empty folder", children: [] },
  { id: "lazy", label: "Not fetched", hasChildren: true },
  { id: "readme", label: "readme.md" },
];

/** A harness so a test can drive the hook and the view together. */
function Harness({ options, ...view }: { options?: Partial<UseTreeOptions<string>> } & Partial<TreeProps<string>>) {
  const tree = useTree<string>({ nodes: NODES, ...options });
  return <Tree aria-label="Files" tree={tree} {...view} />;
}

const setup = (props: React.ComponentProps<typeof Harness> = {}) => render(<Harness {...props} />);

/** Class tokens, split on whitespace — NEVER `toContain`. `"py-2.5".includes("py-2")` is true, so a
 *  substring assert both passes wrong and fails right. */
const tokens = (el: Element) => new Set(el.className.split(/\s+/).filter(Boolean));

const row = (name: string) => screen.getByRole("treeitem", { name }).firstElementChild!;

/** A tree with cascading checkboxes on, which is the selection default the tests below start from. */
const selectable = (props: Partial<UseTreeOptions<string>> = {}) =>
  render(<Harness options={{ selection: "multiple", checkboxes: true, defaultExpanded: ["docs"], ...props }} />);

/** The treeitems currently carrying the tab stop. There must always be exactly one. */
const tabStops = () => screen.getAllByRole("treeitem").filter((el) => el.getAttribute("tabindex") === "0");

/** A tree beside a button that removes the focused row — the focus-recovery fixture. */
function Deletable() {
  const [nodes, setNodes] = React.useState<readonly TreeNode<string>[]>([{ id: "parent", label: "Parent", children: [{ id: "child", label: "Child" }] }]);
  const tree = useTree<string>({ nodes, defaultExpanded: ["parent"] });
  return (
    <div>
      <button type="button" onClick={() => setNodes([{ id: "parent", label: "Parent", children: [] }])}>
        delete
      </button>
      <Tree aria-label="Files" tree={tree} />
    </div>
  );
}

/** A tree that loses a ROOT row — proves an untouched tree never steals focus. */
function Shrinking() {
  const [nodes, setNodes] = React.useState<readonly TreeNode<string>[]>([
    { id: "a", label: "Alpha" },
    { id: "b", label: "Bravo" },
  ]);
  const tree = useTree<string>({ nodes });
  return (
    <div>
      <button type="button" onClick={() => setNodes([{ id: "a", label: "Alpha" }])}>
        shrink
      </button>
      <Tree aria-label="Files" tree={tree} />
    </div>
  );
}

/** A tree whose one unfetched branch hangs forever or rejects, on command. */
function Lazy({ mode }: { mode: "pending" | "fail" }) {
  const [nodes, setNodes] = React.useState<readonly TreeNode<string>[]>([{ id: "remote", label: "Remote", hasChildren: true }]);
  const tree = useTree<string>({
    nodes,
    loadChildren: () => (mode === "fail" ? Promise.reject(new Error("nope")) : new Promise(() => {})),
    onChildrenLoaded: (id, children) => setNodes((n) => attachChildren(n, id, children)),
  });
  return <Tree aria-label="Files" tree={tree} />;
}

/** The fixture tree with a live filter applied, undebounced. */
const filtered = (filter: string, extra: Partial<UseTreeOptions<string>> = {}) => render(<Harness options={{ filter, filterDelay: 0, ...extra }} />);

/** A tree whose filter can be set from outside it, to watch a focused row vanish. */
function Searchable() {
  const [filter, setFilter] = React.useState("");
  const tree = useTree<string>({ nodes: NODES, filter, filterDelay: 0, defaultExpanded: ["docs"] });
  return (
    <div>
      <button type="button" onClick={() => setFilter("readme")}>
        search
      </button>
      <Tree aria-label="Files" tree={tree} />
    </div>
  );
}

/**
 * Give every rendered row a box on a 36px ladder, so the pure hitbox has real geometry to read.
 *
 * Stubbed PER ELEMENT rather than on `Element.prototype`: the prototype spy can only tell rows apart
 * through `this` (the method takes no arguments), and it silently rewrites the geometry of every
 * other element on the page — including the ones testing-library measures. Called after render, and
 * undone in a `finally`.
 */
function stubRects() {
  const undo: (() => void)[] = [];
  for (const item of document.querySelectorAll<HTMLElement>("[role='treeitem']")) {
    const box = item.firstElementChild as HTMLElement | null;
    if (!box) continue;
    const order = ["one", "two", "two-a", "three"].indexOf(item.dataset.treeId ?? "");
    const top = 100 + Math.max(order, 0) * 36;
    const rect = { top, bottom: top + 36, left: 40, right: 400, width: 360, height: 36, x: 40, y: top, toJSON: () => ({}) } as DOMRect;
    const original = box.getBoundingClientRect;
    box.getBoundingClientRect = () => rect;
    undo.push(() => {
      box.getBoundingClientRect = original;
    });
  }
  return {
    restore: () => {
      for (const fn of undo) fn();
    },
  };
}

/** No `aria-label` and no `aria-labelledby` — the `warnNeedsName` fixture. */
function Nameless() {
  const tree = useTree<string>({ nodes: NODES });
  return <Tree tree={tree} />;
}

describe("Tree — roles", () => {
  it("renders tree / treeitem / group", () => {
    setup({ options: { defaultExpanded: ["docs"] } });
    expect(screen.getByRole("tree", { name: "Files" })).toBeInTheDocument();
    expect(screen.getByRole("treeitem", { name: /Documents/ })).toBeInTheDocument();
    // One group per branch that owns LOADED children: `docs`, `notes`, and `empty` (whose
    // `children: []` is an empty branch, not a leaf). `lazy` has none, so it renders no group.
    expect(screen.getAllByRole("group")).toHaveLength(3);
  });

  it("a branch has `aria-expanded`; a leaf has NONE", () => {
    setup();
    expect(screen.getByRole("treeitem", { name: /Documents/ })).toHaveAttribute("aria-expanded", "false");
    // Not `aria-expanded="false"` — a leaf announcing a disclosure it does not have is worse than
    // announcing nothing.
    expect(screen.getByRole("treeitem", { name: "readme.md" })).not.toHaveAttribute("aria-expanded");
  });

  it("`children: []` is a BRANCH — it gets a chevron and `aria-expanded`", () => {
    setup();
    const item = screen.getByRole("treeitem", { name: /Empty folder/ });
    expect(item).toHaveAttribute("aria-expanded", "false");
    expect(item.querySelector("svg")).not.toBeNull();
  });

  it("`hasChildren: true` with no children is a branch too", () => {
    setup();
    expect(screen.getByRole("treeitem", { name: /Not fetched/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("an expanded empty branch shows `emptyMessage` INSIDE its group", () => {
    setup({ options: { defaultExpanded: ["empty"] }, emptyMessage: "No files" });
    const group = screen.getAllByRole("group").find((g) => g.textContent === "No files");
    expect(group).toBeDefined();
  });

  it('an empty tree drops `role="tree"` rather than shipping a childless one', () => {
    render(<Harness options={{ nodes: [] } as Partial<UseTreeOptions<string>>} emptyMessage="Nothing yet" />);
    // `role="tree"` REQUIRES owned treeitem/group children, so an empty one is a violation — and an
    // empty tree is not a tree.
    expect(screen.queryByRole("tree")).toBeNull();
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });
});

describe("Tree — expansion by pointer", () => {
  it("clicking the chevron toggles", async () => {
    const user = userEvent.setup();
    setup();
    const docs = screen.getByRole("treeitem", { name: /Documents/ });
    expect(docs).toHaveAttribute("aria-expanded", "false");

    await user.click(row("Documents").querySelector("[aria-hidden='true']")!);
    expect(docs).toHaveAttribute("aria-expanded", "true");

    await user.click(row("Documents").querySelector("[aria-hidden='true']")!);
    expect(docs).toHaveAttribute("aria-expanded", "false");
  });

  it("a collapsed subtree stays MOUNTED but goes `invisible`", () => {
    /* Mounted, because the `grid-rows` transition needs something to slide — a native `<details>`
     * cannot animate its height. `visibility: hidden` is what takes it out of the accessibility
     * tree and the tab order, and it rides the SAME transition so that happens after the rows have
     * slid away rather than on frame 1.
     *
     * jsdom applies no Tailwind CSS, so a collapsed row is still queryable HERE. That is a property
     * of the test environment, not of the component — hence asserting the CLASS that hides it. */
    setup();
    const wrapper = row("Documents").parentElement!.querySelector("div.grid")!;
    expect(tokens(wrapper)).toContain("invisible");
    expect(tokens(wrapper)).toContain("grid-rows-[0fr]");
  });

  it("clicking the row LABEL does not toggle", async () => {
    // Phase 4 makes this click select/activate. Asserted now so the split between the two gestures
    // is caught the moment it regresses.
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByText("Documents"));
    expect(screen.getByRole("treeitem", { name: /Documents/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("a disabled node is marked and its chevron is inert", async () => {
    const user = userEvent.setup();
    const nodes: TreeNode<string>[] = [{ id: "off", label: "Off limits", disabled: true, children: [{ id: "kid", label: "Kid" }] }];
    render(<Harness options={{ nodes } as Partial<UseTreeOptions<string>>} />);

    const item = screen.getByRole("treeitem", { name: /Off limits/ });
    expect(item).toHaveAttribute("aria-disabled", "true");
    await user.click(item.firstElementChild!.querySelector("[aria-hidden='true']")!);
    expect(item).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Tree — slots", () => {
  it("a `leading` FUNCTION slot receives the row's live state", () => {
    const seen: unknown[] = [];
    const nodes: TreeNode<string>[] = [
      {
        id: "folder",
        label: "Folder",
        leading: (state) => {
          seen.push({ ...state });
          return <span data-testid="glyph">{state.expanded ? "open" : "shut"}</span>;
        },
        children: [{ id: "kid", label: "Kid" }],
      },
    ];
    render(<Harness options={{ nodes, defaultExpanded: ["folder"] } as Partial<UseTreeOptions<string>>} />);

    expect(screen.getByTestId("glyph").textContent).toBe("open");
    expect(seen[0]).toMatchObject({ expanded: true, depth: 0, isBranch: true, selected: false, loading: false });
  });

  it("a caller slot is NEVER aria-hidden — a count chip has to be announced", () => {
    const nodes: TreeNode<string>[] = [{ id: "team", label: "Team", trailing: <span>8</span> }];
    const { rerender } = render(<Harness options={{ nodes } as Partial<UseTreeOptions<string>>} />);
    // The count JOINS the name. Adjacent inline text, so the composed name runs together — the same
    // result `Tabs` documents, and exactly why the override below exists.
    expect(screen.getByRole("treeitem", { name: "Team8" })).toBeInTheDocument();
    expect(screen.getByText("8").parentElement).not.toHaveAttribute("aria-hidden");

    rerender(<Harness options={{ nodes: [{ ...nodes[0]!, ariaLabel: "Team, 8 people" }] } as Partial<UseTreeOptions<string>>} />);
    expect(screen.getByRole("treeitem", { name: "Team, 8 people" })).toBeInTheDocument();
  });

  it("a level where SOME row has a leading slot reserves the column on the rest", () => {
    const nodes: TreeNode<string>[] = [
      { id: "with", label: "With", leading: <svg /> },
      { id: "without", label: "Without" },
    ];
    render(<Harness options={{ nodes } as Partial<UseTreeOptions<string>>} />);
    // Chevron spacer + reserved leading spacer = 2 glyph boxes on the iconless row.
    expect(row("Without").querySelectorAll("[aria-hidden='true']")).toHaveLength(2);
  });
});

describe("Tree — geometry", () => {
  /* The invariant the three guides exist to preserve: switching `guide` must not move a row's
   * chevron or label by one pixel. jsdom computes no layout, so this is asserted on the CLASSES that
   * produce the offsets — the numeric browser measurement is in the phase-2 verification. */
  it.each([
    ["line", "md", ["ml-[1.125rem]", "border-l", "pl-px"]],
    ["dot", "md", ["ml-5"]],
    ["none", "md", ["ml-5"]],
    ["line", "sm", ["ml-[0.875rem]", "border-l", "pl-[0.3125rem]"]],
  ] as const)("guide=%s size=%s indents the group by exactly one 20px step", (guide, size, expected) => {
    setup({ guide, size, options: { defaultExpanded: ["docs"] } });
    const group = screen.getAllByRole("group")[0]!;
    for (const token of expected) expect(tokens(group)).toContain(token);
  });

  it("only `dot` pays its indent back on the row, and only below the root", () => {
    setup({ guide: "dot", options: { defaultExpanded: ["docs"] } });
    // A nested row reaches back over its own mark so the fill covers the dot…
    expect(tokens(row("spec.md"))).toContain("-ml-5");
    // …and a root row has no mark to reach back over.
    expect(tokens(row("readme.md"))).not.toContain("-ml-5");
  });

  it("`line` never pays it back — a fill over a continuous rule would slice it into segments", () => {
    setup({ guide: "line", options: { defaultExpanded: ["docs"] } });
    expect(tokens(row("spec.md"))).not.toContain("-ml-5");
  });

  it("the row ladder is 32 / 36 with the glyph step to match", () => {
    const { unmount } = setup({ size: "sm" });
    expect(tokens(row("readme.md"))).toContain("h-8");
    unmount();
    setup({ size: "md" });
    expect(tokens(row("readme.md"))).toContain("h-9");
  });

  it("the focus ring is inset AND aimed at a DIRECT CHILD, not a descendant", () => {
    setup({ options: { defaultExpanded: ["docs"] } });
    /* On the TREEITEM, targeting `> [data-tree-row]`. It used to be `group-focus-visible/item:` on the
     * row, which is a DESCENDANT selector — a treeitem contains its whole subtree, so focusing a
     * branch lit the ring on every row inside it. Three at once, visible only in a browser, because
     * jsdom applies no CSS and the class assertions all passed. */
    const item = tokens(screen.getByRole("treeitem", { name: /Documents/ }));
    expect(item).toContain("[&:focus-visible>[data-tree-row]]:outline-2");
    // INSET: a positive offset is eaten by the level's rail and the animation wrapper's clip.
    expect(item).toContain("[&:focus-visible>[data-tree-row]]:-outline-offset-2");

    // The row carries the handle and NO focus classes of its own.
    expect(row("spec.md")).toHaveAttribute("data-tree-row");
    const rowTokens = tokens(row("spec.md"));
    for (const token of rowTokens) expect(token).not.toContain("focus-visible");
  });
});

describe("Tree — roving tabindex", () => {
  it("there is EXACTLY one tab stop, before and after every interaction", async () => {
    const user = userEvent.setup();
    setup({ options: { defaultExpanded: ["docs"] } });
    expect(tabStops()).toHaveLength(1);

    await user.tab();
    expect(tabStops()).toHaveLength(1);

    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}{ArrowLeft}{Home}{End}");
    expect(tabStops()).toHaveLength(1);

    await user.click(screen.getByText("spec.md"));
    expect(tabStops()).toHaveLength(1);
  });

  it("the initial tab stop is the first landable row", () => {
    setup();
    expect(tabStops()[0]).toBe(screen.getByRole("treeitem", { name: "Documents" }));
  });

  it("Tab enters the tree once, and Tab again LEAVES it entirely", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">before</button>
        <Harness />
        <button type="button">after</button>
      </>
    );
    screen.getByRole("button", { name: "before" }).focus();

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "Documents" }));

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "after" }));
  });

  it("does NOT preventDefault on Tab", async () => {
    setup();
    const item = screen.getByRole("treeitem", { name: "Documents" });
    item.focus();
    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    item.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it("claims the keys it owns and no others", async () => {
    setup();
    const item = screen.getByRole("treeitem", { name: "Documents" });
    item.focus();
    for (const [key, claimed] of [
      ["ArrowDown", true],
      ["ArrowRight", true],
      ["F5", false],
      ["PageDown", false],
    ] as const) {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      item.dispatchEvent(event);
      expect(event.defaultPrevented, key).toBe(claimed);
    }
  });
});

describe("Tree — the keyboard model, in a real DOM", () => {
  it("→ expands, then descends; ← collapses, then ascends", async () => {
    const user = userEvent.setup();
    setup();
    const docs = screen.getByRole("treeitem", { name: "Documents" });
    docs.focus();

    await user.keyboard("{ArrowRight}");
    expect(docs).toHaveAttribute("aria-expanded", "true");
    expect(document.activeElement).toBe(docs);

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "spec.md" }));

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(docs);

    await user.keyboard("{ArrowLeft}");
    expect(docs).toHaveAttribute("aria-expanded", "false");
  });

  it("typeahead jumps by label, and Space does not trigger it", async () => {
    const user = userEvent.setup();
    setup();
    screen.getByRole("treeitem", { name: "Documents" }).focus();

    await user.keyboard("r");
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "readme.md" }));

    // Space with an empty buffer under `selection: "none"` does nothing at all.
    await user.keyboard(" ");
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "readme.md" }));
  });

  it("typeahead does NOT fire while a text input inside the tree has focus", async () => {
    const user = userEvent.setup();
    // The realistic host: an input BESIDE the tree, which must keep its own keystrokes.
    render(
      <div>
        <input aria-label="rename" />
        <Harness />
      </div>
    );
    const input = screen.getByLabelText("rename");
    input.focus();
    await user.keyboard("read");
    expect(input).toHaveValue("read");
  });

  it("`*` expands the focused node's siblings, at that level only", async () => {
    const user = userEvent.setup();
    setup({ options: { defaultExpanded: ["docs"] } });
    screen.getByRole("treeitem", { name: "spec.md" }).focus();

    await user.keyboard("*");
    // `Notes` is a sibling of `spec.md` and opens…
    expect(screen.getByRole("treeitem", { name: "Notes" })).toHaveAttribute("aria-expanded", "true");
    // …while the PARENT's siblings are untouched.
    expect(screen.getByRole("treeitem", { name: /Empty folder/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("↓ skips a disabled row", async () => {
    const user = userEvent.setup();
    const nodes: TreeNode<string>[] = [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Bravo", disabled: true },
      { id: "c", label: "Charlie" },
    ];
    render(<Harness options={{ nodes } as Partial<UseTreeOptions<string>>} />);
    screen.getByRole("treeitem", { name: "Alpha" }).focus();

    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "Charlie" }));
  });
});

describe("Tree — focus recovery", () => {
  /* Three cases, because losing the tab stop silently ejects the user from the widget and the ways a
   * row can vanish are open-ended. */

  it("collapsing the focused row's ANCESTOR moves focus to that ancestor", async () => {
    const user = userEvent.setup();
    setup({ options: { defaultExpanded: ["docs", "notes"] } });
    screen.getByRole("treeitem", { name: "deep.md" }).focus();

    // Collapse `docs` from its own chevron — `deep.md` is two levels inside it.
    await user.click(row("Documents").querySelector("[aria-hidden='true']")!);
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "Documents" }));
  });

  it("DELETING the focused row moves focus to the nearest visible ancestor", () => {
    render(<Deletable />);
    /* `act`, because React classifies focus as a CONTINUOUS event and batches it — a bare `.focus()`
     * leaves the tab-stop state update pending, so the next synchronous read still sees the old row
     * and the recovery this test is about never gets a chance to run. (A browser flushes promptly,
     * and `userEvent` acts for you; a raw `.focus()` in a test does not.) */
    act(() => screen.getByRole("treeitem", { name: "Child" }).focus());
    expect(document.activeElement).toHaveAttribute("data-tree-id", "child");
    expect(screen.getByRole("treeitem", { name: "Child" })).toHaveAttribute("tabindex", "0");

    /* `fireEvent`, not `userEvent`, and the difference IS the scenario. A real click moves focus to
     * the button first, which means the user deliberately left the tree — recovery must not fire
     * then, and it doesn't. What this asserts is the other case: the tree still holds focus and the
     * row under it disappears (a delete from elsewhere, a websocket update, a filter). */
    fireEvent.click(screen.getByRole("button", { name: "delete" }));

    // Not `<body>` — that is the ejection this exists to prevent.
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "Parent" }));
    expect(screen.getByRole("treeitem", { name: "Parent" })).toHaveAttribute("tabindex", "0");
  });

  it("but a user who deliberately left the tree KEEPS their focus", async () => {
    const user = userEvent.setup();
    render(<Deletable />);
    act(() => screen.getByRole("treeitem", { name: "Child" }).focus());

    const button = screen.getByRole("button", { name: "delete" });
    await user.click(button);
    expect(document.activeElement).toBe(button);
  });

  it("a tree nobody has touched does NOT steal focus when its data changes", async () => {
    const user = userEvent.setup();
    render(<Shrinking />);
    const button = screen.getByRole("button", { name: "shrink" });

    await user.click(button);
    expect(document.activeElement).toBe(button);
  });
});

describe("Tree — selection", () => {
  it("`aria-multiselectable` appears only under `multiple`", () => {
    const { unmount } = selectable();
    expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
    unmount();

    setup({ options: { selection: "single" } });
    expect(screen.getByRole("tree")).not.toHaveAttribute("aria-multiselectable");
  });

  it("uses `aria-selected` WITHOUT checkboxes and `aria-checked` WITH them — never both", () => {
    const { unmount } = selectable({ checkboxes: false, defaultSelected: ["spec"] });
    const row = screen.getByRole("treeitem", { name: "spec.md" });
    expect(row).toHaveAttribute("aria-selected", "true");
    expect(row).not.toHaveAttribute("aria-checked");
    unmount();

    selectable({ defaultSelected: ["spec"] });
    const checkedRow = screen.getByRole("treeitem", { name: "spec.md" });
    expect(checkedRow).toHaveAttribute("aria-checked", "true");
    expect(checkedRow).not.toHaveAttribute("aria-selected");
  });

  it('under `selection: "none"` a row reports NEITHER', () => {
    setup();
    const row = screen.getByRole("treeitem", { name: "readme.md" });
    expect(row).not.toHaveAttribute("aria-selected");
    expect(row).not.toHaveAttribute("aria-checked");
  });

  it('`aria-checked="mixed"` lands on the TREEITEM, never on the marker', () => {
    selectable({ defaultSelected: ["spec"] });
    const branch = screen.getByRole("treeitem", { name: /Documents/ });
    expect(branch).toHaveAttribute("aria-checked", "mixed");
    // The marker is paint: `aria-hidden`, no role, no state of its own.
    const glyphs = [...row("Documents").querySelectorAll("[aria-hidden='true']")];
    for (const el of glyphs) expect(el).not.toHaveAttribute("aria-checked");
  });

  it("the marker is not focusable and not in the tab order", () => {
    selectable();
    const markers = [...row("readme.md").querySelectorAll("span[aria-hidden='true']")];
    expect(markers.length).toBeGreaterThan(0);
    for (const el of markers) {
      expect(el).not.toHaveAttribute("tabindex");
      expect(el.tagName).toBe("SPAN");
    }
    // Still exactly one tab stop for the whole widget.
    expect(tabStops()).toHaveLength(1);
  });

  it("clicking the CHEVRON expands without selecting", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    selectable({ defaultExpanded: [], onSelectedChange });

    await user.click(row("Documents").querySelector("span[aria-hidden='true']")!);
    expect(screen.getByRole("treeitem", { name: /Documents/ })).toHaveAttribute("aria-expanded", "true");
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it("a row click commits EXACTLY ONCE", async () => {
    /* Assert the COMMIT COUNT, not just the resulting state. A Base UI Checkbox click bubbles twice
     * and it bit us before; the marker here is a span, but the row's own handler plus a nested
     * element is the same hazard — and three commits reading stale state all produce a DOM that
     * looks right. */
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    selectable({ onSelectedChange });

    await user.click(screen.getByText("spec.md"));
    expect(onSelectedChange).toHaveBeenCalledTimes(1);
    expect([...onSelectedChange.mock.calls[0]![0]]).toEqual(["spec"]);
  });

  it("under `single` a second click on the SAME row activates instead of deselecting", async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    render(<Harness options={{ selection: "single", onActivate, defaultExpanded: ["docs"] }} />);

    await user.click(screen.getByText("spec.md"));
    expect(screen.getByRole("treeitem", { name: "spec.md" })).toHaveAttribute("aria-selected", "true");
    expect(onActivate).not.toHaveBeenCalled();

    await user.click(screen.getByText("spec.md"));
    expect(onActivate).toHaveBeenCalledTimes(1);
    // Still selected — the row must not go dark at the moment it fires `onActivate`.
    expect(screen.getByRole("treeitem", { name: "spec.md" })).toHaveAttribute("aria-selected", "true");
  });

  it("under `none` a click activates and selects nothing", async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    setup({ options: { onActivate, defaultExpanded: ["docs"] } });

    await user.click(screen.getByText("spec.md"));
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("treeitem", { name: "spec.md" })).not.toHaveAttribute("aria-selected");
  });

  it("a DISABLED row cannot be clicked, and cannot even take focus", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    const onActivate = vi.fn();
    const nodes: TreeNode<string>[] = [
      { id: "on", label: "On" },
      { id: "off", label: "Off", disabled: true },
    ];
    render(<Harness options={{ nodes, selection: "multiple", onSelectedChange, onActivate } as Partial<UseTreeOptions<string>>} />);

    await user.click(screen.getByText("Off"));
    expect(onSelectedChange).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
    // "Not even focus": the `<li>` has a tabindex, so a click would otherwise land the tab stop on a
    // row that can never be selected or activated.
    expect(document.activeElement).not.toBe(screen.getByRole("treeitem", { name: "Off" }));
  });

  it("Space toggles, and Shift+↓ extends the range", async () => {
    const user = userEvent.setup();
    render(<Harness options={{ selection: "multiple", checkboxes: true, defaultExpanded: ["docs"] }} />);
    act(() => screen.getByRole("treeitem", { name: "spec.md" }).focus());

    await user.keyboard(" ");
    expect(screen.getByRole("treeitem", { name: "spec.md" })).toHaveAttribute("aria-checked", "true");

    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(screen.getByRole("treeitem", { name: /Notes/ })).toHaveAttribute("aria-checked", "true");
  });

  it("selected, hovered and selected+hovered are THREE distinct treatments", () => {
    /* The bug we refused to port from UUI's table: selected and hovered were both the same fill, so
     * selection vanished the moment the pointer moved. `bg-bg-ghost-hover` is TRANSLUCENT, so a
     * hovered-and-selected row composites to a visibly third state. Asserted here on the classes
     * (jsdom computes no compositing); the pixel measurement is in the browser pass. */
    selectable({ checkboxes: false, defaultSelected: ["spec"] });
    const selectedRow = tokens(row("spec.md"));
    const idleRow = tokens(row("readme.md"));

    expect(selectedRow).toContain("bg-bg-brand-soft");
    expect(selectedRow).toContain("text-fg-brand");
    /* The selected row DEEPENS its tint rather than taking the ghost wash. `background-color` holds
     * one value, so a translucent wash would REPLACE the brand fill and composite over the card
     * instead — selection would vanish under the cursor, which is the UUI table bug. */
    expect(selectedRow).toContain("hover:bg-utility-brand-soft-hover");
    expect(selectedRow).not.toContain("hover:bg-bg-ghost-hover");
    expect(idleRow).not.toContain("bg-bg-brand-soft");
    expect(idleRow).toContain("hover:bg-bg-ghost-hover");
  });

  it("an inherited row shows as checked under cascade, without being in the stored set", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    selectable({ onSelectedChange });

    await user.click(screen.getByText("Documents"));
    expect([...onSelectedChange.mock.calls[0]![0]]).toEqual(["docs"]);
    // The child was never stored, and it still renders checked.
    expect(screen.getByRole("treeitem", { name: "spec.md" })).toHaveAttribute("aria-checked", "true");
  });

  it("has no axe violations with checkboxes and a mixed branch", async () => {
    const { container } = selectable({ defaultSelected: ["spec"] });
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Tree — async chrome", () => {
  it("a loading branch is `aria-busy`, swaps the chevron for a spinner, and shows TWO bars", async () => {
    const user = userEvent.setup();
    render(<Lazy mode="pending" />);
    await user.click(row("Remote").querySelector("span[aria-hidden='true']")!);

    const item = screen.getByRole("treeitem", { name: /Remote/ });
    expect(item).toHaveAttribute("aria-busy", "true");
    expect(item.querySelector(".animate-spin")).not.toBeNull();
    // Two, not one: a single bar reads as a real row that failed to render. Both `aria-hidden`, so
    // the group announces as empty — correct only because `aria-busy` above says why.
    const bars = [...item.querySelectorAll(".animate-pulse")];
    expect(bars).toHaveLength(2);
    for (const bar of bars) expect(bar).toHaveAttribute("aria-hidden", "true");
  });

  it('a failed branch shows an error glyph and a retry button in `<li role="none">`', async () => {
    const user = userEvent.setup();
    render(<Lazy mode="fail" />);
    await user.click(row("Remote").querySelector("span[aria-hidden='true']")!);

    const retry = await screen.findByRole("button", { name: "Retry" });
    /* A SIBLING of the treeitems, in `<li role="none">`. It IS a DOM descendant of the parent
     * treeitem and cannot be otherwise — APG puts `role="group"` inside the treeitem that owns it —
     * so the guarantee that matters is the NAME: the row is named from its row box, which stops at
     * the subtree boundary, so "Retry" never becomes part of "Remote". */
    expect(retry.closest("li")).toHaveAttribute("role", "none");
    expect(retry.closest("[role='treeitem']")).toBe(screen.getByRole("treeitem", { name: /Remote/ }));
    expect(screen.getByRole("treeitem", { name: /Remote/ })).toHaveAccessibleName("Remote");

    const item = screen.getByRole("treeitem", { name: /Remote/ });
    expect(item).not.toHaveAttribute("aria-busy");
    // The error mark rides the chevron slot, so a collapsed-again branch still reads as broken.
    expect(tokens(row("Remote").querySelector("span[aria-hidden='true']")!)).toContain("text-fg-error");
  });

  it("the retry button is tabbable but NOT reachable by ↓", async () => {
    const user = userEvent.setup();
    render(<Lazy mode="fail" />);
    await user.click(row("Remote").querySelector("span[aria-hidden='true']")!);
    await screen.findByRole("button", { name: "Retry" });

    // A genuine second tab stop, which APG allows for interactive content inside a tree…
    act(() => screen.getByRole("treeitem", { name: /Remote/ }).focus());
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Retry" }));

    // …and it is not in `tree.visible`, so the arrows skip it entirely.
    act(() => screen.getByRole("treeitem", { name: /Remote/ }).focus());
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: /Remote/ }));
  });

  it("focusing the retry button does not drag the tab stop onto its row", async () => {
    const user = userEvent.setup();
    render(<Lazy mode="fail" />);
    await user.click(row("Remote").querySelector("span[aria-hidden='true']")!);
    const retry = await screen.findByRole("button", { name: "Retry" });

    act(() => retry.focus());
    // The treeitem's `onFocus` filters to its own target, so a bubbled focus from inside is ignored.
    expect(tabStops()).toHaveLength(1);
  });

  it("has no axe violations while loading, and while failed", async () => {
    const user = userEvent.setup();
    const pending = render(<Lazy mode="pending" />);
    await user.click(row("Remote").querySelector("span[aria-hidden='true']")!);
    expect(await axe(pending.container)).toHaveNoViolations();
    pending.unmount();

    const failed = render(<Lazy mode="fail" />);
    await user.click(row("Remote").querySelector("span[aria-hidden='true']")!);
    await screen.findByRole("button", { name: "Retry" });
    expect(await axe(failed.container)).toHaveNoViolations();
  });
});

describe("Tree — filter", () => {
  it("`<mark>` wraps the matched substring, on MATCHES only", () => {
    filtered("spec");
    const marks = [...screen.getByRole("tree").querySelectorAll("mark")];
    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveTextContent("spec");
    // `Documents` is kept as an ancestor-of-a-match and is deliberately NOT marked — that is how a
    // reader tells "this row matched" from "this row is on the way to one".
    expect(row("Documents").querySelector("mark")).toBeNull();
  });

  it("a case-insensitive match still marks the ORIGINAL casing", () => {
    filtered("DOC");
    expect(screen.getByRole("tree").querySelector("mark")).toHaveTextContent("Doc");
  });

  it("the no-match message quotes the query and differs from `emptyMessage`", () => {
    /* No UNLOADED branch in this fixture, deliberately: one is always KEPT during a filter (we cannot
     * know whether it matches), so a tree containing one can never reach the no-match state at all. */
    const loaded: TreeNode<string>[] = [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Bravo" },
    ];
    const { unmount } = render(<Harness options={{ nodes: loaded, filter: "zzzz", filterDelay: 0 } as Partial<UseTreeOptions<string>>} />);
    expect(screen.getByText(/No matches for/)).toHaveTextContent("zzzz");
    expect(screen.queryByText("Nothing here")).toBeNull();
    unmount();

    // …and an empty tree with no filter says the other thing.
    render(<Harness options={{ nodes: [] } as Partial<UseTreeOptions<string>>} emptyMessage="Nothing yet" />);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });

  it("an UNLOADED branch survives a filter that matches nothing, and is not marked", () => {
    filtered("zzzz");
    // Hiding it would CLAIM it does not match, which we cannot know.
    const kept = screen.getByRole("treeitem", { name: /Not fetched/ });
    expect(kept).toBeInTheDocument();
    expect(screen.getByRole("tree").querySelector("mark")).toBeNull();
    /* …and it is NOT force-opened. "Open everything kept" would report `aria-expanded="true"` over an
     * empty group — the same lie `expandAll()` refuses to tell about an unfetched branch. */
    expect(kept).toHaveAttribute("aria-expanded", "false");
  });

  it("the CHEVRON agrees with the group it controls", () => {
    /* They used to be two derivations — `TreeRow` read `expanded` while `TreeItem` resolved the filter
     * override — so under a filter the chevron pointed CLOSED on a row whose children were on screen.
     * One value, passed down. */
    filtered("deep");
    const branch = screen.getAllByRole("treeitem", { name: /Documents/ })[0]!;
    expect(branch).toHaveAttribute("aria-expanded", "true");
    expect(branch.querySelector("svg")!.className.baseVal || branch.querySelector("svg")!.getAttribute("class")).toContain("rotate-90");
  });

  it("a kept branch is open only when it has a KEPT CHILD to show", () => {
    // "Documents" matches on its own name; nothing inside it does.
    filtered("Documents");
    expect(screen.getByRole("treeitem", { name: /Documents/ })).toHaveAttribute("aria-expanded", "false");
    // …while a branch kept BECAUSE of a descendant does open, so the path is walkable.
    const { unmount } = filtered("deep");
    expect(screen.getAllByRole("treeitem", { name: /Documents/ })[1]).toHaveAttribute("aria-expanded", "true");
    unmount();
  });

  it("focus RECOVERS when the focused row is filtered away", () => {
    render(<Searchable />);
    act(() => screen.getByRole("treeitem", { name: "spec.md" }).focus());

    // `fireEvent`, so focus stays in the tree — the row vanishes underneath it.
    fireEvent.click(screen.getByRole("button", { name: "search" }));
    expect(screen.queryByRole("treeitem", { name: "spec.md" })).toBeNull();
    // Never `<body>`: landing nowhere ejects the user from the widget.
    expect(document.activeElement).toHaveAttribute("role", "treeitem");
    expect(tabStops()).toHaveLength(1);
  });

  it("a regex-special query renders without throwing", () => {
    // The highlight splits by INDEX rather than building a regex, so the caller's own text is never
    // re-parsed as a pattern — but the query still has to survive reaching it.
    for (const q of ["a(b", "[", "*", "\\", "?)"]) {
      const { unmount } = filtered(q);
      expect(screen.getByRole("tree")).toBeInTheDocument();
      unmount();
    }
  });

  it("has no axe violations while filtering", async () => {
    const { container } = filtered("spec");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Tree — reorder", () => {
  const REORDER_NODES: readonly TreeNode<string>[] = [
    { id: "one", label: "One" },
    { id: "two", label: "Two", children: [{ id: "two-a", label: "Two A" }] },
    { id: "three", label: "Three" },
  ];

  const reorderable = (onMove: (m: TreeMove<string>) => void, extra: Partial<UseTreeOptions<string>> = {}) =>
    render(<Harness options={{ nodes: REORDER_NODES, reorder: { onMove }, defaultExpanded: ["two"], ...extra } as Partial<UseTreeOptions<string>>} />);

  it("Alt+↓ fires `onMove` exactly ONCE with the right payload, and focus follows the node", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    reorderable(onMove);
    act(() => screen.getByRole("treeitem", { name: "One" }).focus());

    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({ id: "one", target: "two", position: "after" });
    // Focus STAYS on the moved node rather than on the slot it left.
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "One" }));
  });

  it("Alt+→ indents into the previous sibling; Alt+← outdents to after the parent", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    reorderable(onMove);

    act(() => screen.getByRole("treeitem", { name: "Two" }).focus());
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(onMove).toHaveBeenLastCalledWith({ id: "two", target: "one", position: "child" });

    act(() => screen.getByRole("treeitem", { name: "Two A" }).focus());
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");
    expect(onMove).toHaveBeenLastCalledWith({ id: "two-a", target: "two", position: "after" });
  });

  it("a REFUSED move announces nothing and fires nothing", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    reorderable(onMove);
    act(() => screen.getByRole("treeitem", { name: "One" }).focus());

    // Nothing above the first sibling — a wall, not an error.
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(onMove).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("the live region receives ONE message per committed move", async () => {
    vi.useFakeTimers();
    try {
      const onMove = vi.fn();
      reorderable(onMove);
      act(() => screen.getByRole("treeitem", { name: "One" }).focus());

      const item = screen.getByRole("treeitem", { name: "One" });
      // Three moves in a burst, the shape a held `Alt+↓` produces.
      for (let i = 0; i < 3; i++) {
        fireEvent.keyDown(item, { key: "ArrowDown", altKey: true });
      }
      act(() => {
        vi.advanceTimersByTime(400);
      });
      // Debounced to the LAST one: a reader hearing six announcements is worse off than hearing none.
      expect(screen.getByRole("status").textContent).toBe("One moved after Two");
    } finally {
      vi.useRealTimers();
    }
  });

  it("reorder is inert when `reorder` is absent, and while FILTERING", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();

    const plain = render(<Harness options={{ nodes: REORDER_NODES } as Partial<UseTreeOptions<string>>} />);
    act(() => screen.getByRole("treeitem", { name: "One" }).focus());
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(onMove).not.toHaveBeenCalled();
    plain.unmount();

    reorderable(onMove, { filter: "One", filterDelay: 0 });
    act(() => screen.getByRole("treeitem", { name: "One" }).focus());
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(onMove).not.toHaveBeenCalled();
  });

  it("a pointer drag under the threshold is a CLICK, not a drag", () => {
    const onMove = vi.fn();
    reorderable(onMove);
    const stub = stubRects();
    try {
      const box = row("One");

      // 3px — below the 4px threshold, so no drag ever activates and no preview appears.
      fireEvent.mouseDown(box, { clientX: 200, clientY: 118 });
      fireEvent.mouseMove(document, { clientX: 200, clientY: 121 });
      expect(document.querySelector(".shadow-md")).toBeNull();
      fireEvent.mouseUp(document, { clientX: 200, clientY: 121 });
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      stub.restore();
    }
  });

  it("a pointer drag past the threshold commits ONCE, with the hitbox's position", () => {
    const onMove = vi.fn();
    reorderable(onMove);
    const stub = stubRects();
    try {
      // From row `one` (100…136) down into the bottom band of `three` (208…244).
      fireEvent.mouseDown(row("One"), { clientX: 200, clientY: 118 });
      fireEvent.mouseMove(document, { clientX: 200, clientY: 240 });
      // The preview follows the cursor.
      expect(document.querySelector(".shadow-md")?.textContent).toBe("One");
      fireEvent.mouseUp(document, { clientX: 200, clientY: 240 });

      expect(onMove).toHaveBeenCalledTimes(1);
      expect(onMove).toHaveBeenCalledWith({ id: "one", target: "three", position: "after" });
      // …and the preview is gone.
      expect(document.querySelector(".shadow-md")).toBeNull();
    } finally {
      stub.restore();
    }
  });

  it("a drop onto the node's OWN DESCENDANT is refused, and draws no indicator", () => {
    const onMove = vi.fn();
    reorderable(onMove);
    const stub = stubRects();
    try {
      // `two` dragged into the middle of `two-a`, its own child.
      fireEvent.mouseDown(row("Two"), { clientX: 200, clientY: 154 });
      fireEvent.mouseMove(document, { clientX: 200, clientY: 190 });
      // No indicator at all for a drop that will be refused.
      expect(document.querySelector(".bg-bg-brand")).toBeNull();
      fireEvent.mouseUp(document, { clientX: 200, clientY: 190 });
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      stub.restore();
    }
  });

  it("unmounting MID-DRAG removes the listeners instead of firing into a dead tree", () => {
    const onMove = vi.fn();
    const view = reorderable(onMove);
    const stub = stubRects();
    try {
      fireEvent.mouseDown(row("One"), { clientX: 200, clientY: 118 });
      fireEvent.mouseMove(document, { clientX: 200, clientY: 240 });
      view.unmount();

      // The gesture continues in the document; nothing must answer it.
      fireEvent.mouseMove(document, { clientX: 200, clientY: 240 });
      fireEvent.mouseUp(document, { clientX: 200, clientY: 240 });
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      stub.restore();
    }
  });

  it("Escape mid-drag cancels cleanly, with no residue", () => {
    const onMove = vi.fn();
    reorderable(onMove);
    const stub = stubRects();
    try {
      fireEvent.mouseDown(row("One"), { clientX: 200, clientY: 118 });
      fireEvent.mouseMove(document, { clientX: 200, clientY: 240 });
      fireEvent.keyDown(document, { key: "Escape" });
      expect(document.querySelector(".shadow-md")).toBeNull();

      fireEvent.mouseUp(document, { clientX: 200, clientY: 240 });
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      stub.restore();
    }
  });
});

describe("Tree — accessibility", () => {
  it("warns when it has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const nameless = render(<Nameless />);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("accessible name"));
      nameless.unmount();
    } finally {
      warn.mockRestore();
    }
  });

  it("has no axe violations, collapsed", async () => {
    const { container } = setup();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations, three levels expanded", async () => {
    const { container } = setup({ options: { defaultExpanded: ["docs", "notes", "empty"] } });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with a focused node", async () => {
    const { container } = setup({ options: { defaultExpanded: ["docs"] } });
    screen.getByRole("treeitem", { name: "spec.md" }).focus();
    expect(await axe(container)).toHaveNoViolations();
  });
});
