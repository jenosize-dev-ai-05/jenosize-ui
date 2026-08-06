import * as React from "react";

import { Card, Tree, useTree, type TreeGuide, type TreeNode, type TreeSelectionMode, type TreeSize } from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { PageHeader } from "../ui/PageHeader";

/* ─────────────────────────────────────────────────────────────────────── page */

export function TreePage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Tree"
        description="A content hierarchy — file browsers, org charts, nested category pickers, permission trees. The one component in the library that claims role=tree, which is why it owes the whole APG keyboard model. Depth is structural: a real <ul role=group> per level."
        importLine='import { Tree, useTree } from "jenosizeui"'
      />

      <KitchenSink />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── kitchen sink */

const SIZES: TreeSize[] = ["sm", "md"];
const GUIDES: TreeGuide[] = ["line", "dot", "none"];
const SELECTIONS: TreeSelectionMode[] = ["none", "single", "multiple"];

/* The demo hierarchy. Three levels, one EMPTY branch (`children: []`) and one unfetched branch
 * (`hasChildren: true`), because those two are the cases a flat "does it have children" reading gets
 * wrong — and a reader has to be able to see the difference. */
const NODES: readonly TreeNode<string>[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "components",
        label: "components",
        children: [
          { id: "button", label: "Button.tsx" },
          { id: "input", label: "Input.tsx" },
        ],
      },
      { id: "lib", label: "lib", children: [{ id: "cn", label: "cn.ts" }] },
      { id: "index", label: "index.ts" },
    ],
  },
  { id: "dist", label: "dist", hasChildren: true },
  { id: "scratch", label: "scratch", children: [] },
  { id: "readme", label: "README.md" },
  { id: "lockfile", label: "pnpm-lock.yaml", disabled: true },
];

/* Inlined in the snippet below rather than referenced, because `snippet:check` requires shown code to
 * name only symbols the reader can see — `nodes={NODES}` would be a page-local const. */
const NODES_SOURCE = `const NODES = [
  {
    id: "src",
    label: "src",
    children: [
      { id: "components", label: "components", children: [{ id: "button", label: "Button.tsx" }] },
      { id: "index", label: "index.ts" },
    ],
  },

  // \`hasChildren\` with no \`children\` — a branch that has not been fetched yet
  { id: "dist", label: "dist", hasChildren: true },

  // \`children: []\` — an EMPTY branch. It keeps its chevron and opens to \`emptyMessage\`.
  { id: "scratch", label: "scratch", children: [] },

  { id: "readme", label: "README.md" },
  { id: "lockfile", label: "pnpm-lock.yaml", disabled: true },
] as const;`;

function buildTreeCode(state: {
  size: TreeSize;
  guide: TreeGuide;
  emptyMessage: string;
  expanded: readonly string[];
  selection: TreeSelectionMode;
  checkboxes: boolean;
}) {
  // Serialized from the SAME state the preview renders from, so the two cannot drift.
  const view = [
    "<Tree",
    `  aria-label="Project files"`,
    "  tree={tree}",
    state.size === "md" ? null : `  size="${state.size}"`,
    state.guide === "line" ? null : `  guide="${state.guide}"`,
    state.emptyMessage ? `  emptyMessage="${state.emptyMessage}"` : null,
    "/>",
  ].filter((line) => line !== null);

  const hook = [
    "  nodes: NODES",
    state.expanded.length > 0 ? `  defaultExpanded: [${state.expanded.map((id) => `"${id}"`).join(", ")}]` : null,
    state.selection === "none" ? null : `  selection: "${state.selection}"`,
    // `checkboxes` is IGNORED unless selection is "multiple" — so the generated code omits it there
    // rather than teaching a dead prop.
    state.checkboxes && state.selection === "multiple" ? "  checkboxes: true" : null,
  ].filter((line) => line !== null);

  return `${NODES_SOURCE}

// The hierarchy lives on the HOOK, never on the view — five stateful axes, one owner.
const tree = useTree({
${hook.join(",\n")},
});

${view.join("\n")}`;
}

function KitchenSink() {
  const [size, setSize] = React.useState<TreeSize>("md");
  const [guide, setGuide] = React.useState<TreeGuide>("line");
  const [emptyMessage, setEmptyMessage] = React.useState("Empty folder");
  const [selection, setSelection] = React.useState<TreeSelectionMode>("none");
  const [checkboxes, setCheckboxes] = React.useState(false);

  const tree = useTree({ nodes: NODES, defaultExpanded: ["src", "components"], selection, checkboxes });

  return (
    <section className="flex flex-col gap-4">
      <Category
        divider="bottom"
        title="Playground"
        description="Every presentational prop, live. Switch `guide` and watch the chevrons and labels hold their column — all three share the same 20px indent and the same axis. Expand `scratch` for the empty-branch message; `dist` is a branch whose children have not been fetched, so it opens to nothing until phase 5's loader is wired."
      />
      <Card variant="outlined" padding="lg" className="flex flex-col gap-6">
        <ControlPanel className="grid grid-cols-2 items-end gap-4 sm:grid-cols-3">
          <ControlSelect label="Size" value={size} options={SIZES} onChange={setSize} />
          <ControlSelect label="Guide" value={guide} options={GUIDES} onChange={setGuide} />
          <ControlSelect label="Selection" value={selection} options={SELECTIONS} onChange={setSelection} />
          <ControlToggle
            label="Checkboxes"
            checked={checkboxes}
            onChange={setCheckboxes}
            hint="Cascading tri-state. Ignored unless selection is multiple."
            disabled={selection !== "multiple"}
          />
          <ControlTextInput label="Empty message" value={emptyMessage} onChange={setEmptyMessage} />
        </ControlPanel>

        <Card variant="outlined" padding="sm" className="min-w-0 sm:max-w-md">
          <Tree aria-label="Project files" tree={tree} size={size} guide={guide} emptyMessage={emptyMessage} />
        </Card>
      </Card>
      <CodeBlock code={buildTreeCode({ size, guide, emptyMessage, expanded: ["src", "components"], selection, checkboxes })} />
    </section>
  );
}
