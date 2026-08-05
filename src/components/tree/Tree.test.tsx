import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Tree } from "./Tree";
import { useTree } from "./use-tree";

import type { TreeNode } from "./nodes";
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

  it("the focus ring is INSET — a positive offset is eaten by the rail and the overflow clip", () => {
    setup();
    const cls = tokens(row("readme.md"));
    expect(cls).toContain("group-focus-visible/item:-outline-offset-2");
    expect(cls).toContain("group-focus-visible/item:outline-2");
  });
});

describe("Tree — accessibility", () => {
  it("warns when it has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const tree = renderNameless();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("accessible name"));
      tree.unmount();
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
});

function renderNameless() {
  function Nameless() {
    const tree = useTree<string>({ nodes: NODES });
    return <Tree tree={tree} />;
  }
  return render(<Nameless />);
}
