import { Search } from "lucide-react";
import * as React from "react";

import {
  applyTreeMove,
  attachChildren,
  Badge,
  Button,
  Card,
  Input,
  Tree,
  useTree,
  type TreeGuide,
  type TreeNode,
  type TreeSelectionMode,
  type TreeSize,
} from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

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

      <section className="flex flex-col gap-10">
        <Category
          title="Behaviour"
          description="The things a variant grid never shows — what the component does under real conditions, driven rather than described."
        />
        <AsyncStory />
        <FilterStory />
        <ReorderStory />
      </section>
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

/* ────────────────────────────────────────────────────────── async / lazy loading */

const LATENCIES = ["0", "300", "1500"] as const;

const REMOTE: readonly TreeNode<string>[] = [
  { id: "us-east", label: "us-east-1", hasChildren: true },
  { id: "eu-west", label: "eu-west-1", hasChildren: true },
  { id: "ap-south", label: "ap-southeast-2", hasChildren: true },
];

const ASYNC_CODE = `const [nodes, setNodes] = React.useState([
  { id: "us-east", label: "us-east-1", hasChildren: true },
  { id: "eu-west", label: "eu-west-1", hasChildren: true },
]);

const tree = useTree({
  nodes,
  // Fires once, on FIRST expand. The hook never merges — it reports, you own the data.
  loadChildren: (node) => api.instances(node.id),
  onChildrenLoaded: (id, children) => setNodes((n) => attachChildren(n, id, children)),
});

<Tree aria-label="Regions" tree={tree} />

{/* a failure is recoverable, and \`retryLoad\` is the ONLY way back —
    re-expanding a broken branch must not spend a request nobody asked for */}
<Button onClick={() => tree.retryLoad("eu-west")}>Retry</Button>`;

function AsyncStory() {
  const [latency, setLatency] = React.useState<(typeof LATENCIES)[number]>("300");
  const [failNext, setFailNext] = React.useState(false);
  const [nodes, setNodes] = React.useState(REMOTE);
  const [fetches, setFetches] = React.useState(0);

  // Read through refs so `loadChildren` never closes over a stale control value: the resolver is
  // called from an expand that happened LATER than the render that created it.
  const latencyRef = React.useRef(latency);
  const failRef = React.useRef(failNext);
  latencyRef.current = latency;
  failRef.current = failNext;

  const tree = useTree({
    nodes,
    loadChildren: (node) => {
      setFetches((n) => n + 1);
      const shouldFail = failRef.current;
      const delay = Number(latencyRef.current);
      return new Promise<readonly TreeNode<string>[]>((resolve, reject) => {
        setTimeout(() => {
          if (shouldFail) reject(new Error("Network error"));
          else {
            resolve([
              { id: `${node.id}-a`, label: `${node.id}-web-01` },
              { id: `${node.id}-b`, label: `${node.id}-web-02` },
              { id: `${node.id}-db`, label: `${node.id}-db`, hasChildren: true },
            ]);
          }
        }, delay);
      });
    },
    // The caller merges. Keyed by the id the hook reports, so a result can never land on the wrong
    // branch even when two are in flight at once.
    onChildrenLoaded: (id, children) => setNodes((n) => attachChildren(n, id, children)),
  });

  return (
    <StoryPlayground
      title="Lazy children, and a failure you can actually reach"
      description="A branch fetches on FIRST expand. Collapse and reopen: no second request. Turn on “next fetch fails”, expand a region, and recover with Retry — re-expanding a broken branch deliberately does nothing, because a user who reopens a folder should not silently spend a request. Then press Expand all and watch the counter stay put: one keystroke must never fan out into an unbounded request storm."
      controls={
        <>
          <ControlSelect label="Latency (ms)" value={latency} options={LATENCIES} onChange={setLatency} />
          <ControlToggle label="Next fetch fails" checked={failNext} onChange={setFailNext} />
          <div className="flex flex-col gap-2">
            <Button size="sm" variant="secondary" onClick={() => tree.expandAll()}>
              Expand all
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setNodes(REMOTE);
                setFetches(0);
              }}
            >
              Reset
            </Button>
          </div>
          <Card variant="subtle" padding="sm" className="flex items-center justify-between">
            <span className="text-sm text-fg-muted">Fetches fired</span>
            <Badge color="neutral">{fetches}</Badge>
          </Card>
        </>
      }
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <Tree aria-label="Regions" tree={tree} />
        </Card>
      }
      footer={<CodeBlock code={ASYNC_CODE} />}
      stageClassName="items-start"
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────── filter */

const FILTER_NODES: readonly TreeNode<string>[] = [
  {
    id: "app",
    label: "app",
    children: [
      {
        id: "routes",
        label: "routes",
        children: [
          { id: "login", label: "login.tsx" },
          { id: "signup", label: "signup.tsx" },
        ],
      },
      { id: "hooks", label: "hooks", children: [{ id: "use-auth", label: "use-auth.ts" }] },
    ],
  },
  {
    id: "server",
    label: "server",
    children: [
      { id: "auth", label: "auth.ts" },
      { id: "db", label: "db.ts" },
    ],
  },
  { id: "logs", label: "logs", hasChildren: true },
];

const FILTER_CODE = `const NODES = [
  {
    id: "app",
    label: "app",
    children: [
      { id: "routes", label: "routes", children: [{ id: "login", label: "login.tsx" }] },
      { id: "hooks", label: "hooks", children: [{ id: "use-auth", label: "use-auth.ts" }] },
    ],
  },
  { id: "server", label: "server", children: [{ id: "auth", label: "auth.ts" }] },

  // an UNFETCHED branch is always KEPT and never marked — we cannot know whether it matches
  { id: "logs", label: "logs", hasChildren: true },
];

// \`filter\` is YOUR search box's state. There is no \`onFilterChange\`, so there is
// nothing to desync — and the tree never writes to \`expanded\` while filtering,
// which is the entire reason clearing the box restores the tree exactly.
const [query, setQuery] = React.useState("");

const tree = useTree({ nodes: NODES, filter: query, defaultExpanded: ["server"] });

<Input value={query} onChange={setQuery} leading={<Search />} placeholder="Filter files" />
<Tree aria-label="Files" tree={tree} />

// searching the ID as well as the label, for rich labels the default cannot read
useTree({ nodes: NODES, filter: query, match: (node, q) => node.id.includes(q) })`;

function FilterStory() {
  const [query, setQuery] = React.useState("");
  const [byId, setById] = React.useState(false);

  const tree = useTree({
    nodes: FILTER_NODES,
    filter: query,
    // The documented escape hatch: a caller whose labels are rich nodes supplies matching.
    match: byId ? (node, q) => node.id.toLowerCase().includes(q.trim().toLowerCase()) : undefined,
    // Seeded so the RESTORE is visible: filter, clear, and this exact expansion comes back.
    defaultExpanded: ["server"],
  });

  return (
    <StoryPlayground
      title="Filter, and the restore that costs nothing"
      description="Matches keep their whole ancestor chain, and every kept branch opens so the path is walkable. Only genuine matches are marked — an ancestor on the way to one is not, which is how you tell them apart. Then CLEAR the box: `server` is open and nothing else, exactly as it started. That is not a snapshot being replayed; filtering never writes to `expanded` at all, so there is nothing to restore. Try `auth` (three depths), `zzz` (the no-match state), and the id switch."
      controls={
        <>
          <Input aria-label="Filter files" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter files" leading={<Search />} />
          <ControlToggle label="Match on id" checked={byId} onChange={setById} hint="A custom `match`, for labels the default cannot read." />
          <Card variant="subtle" padding="sm" className="flex flex-col gap-1">
            <span className="text-xs text-fg-muted">Matched</span>
            <span className="font-mono text-xs text-fg">{tree.matches.size === 0 ? "—" : [...tree.matches].join(", ")}</span>
            <span className="mt-1 text-xs text-fg-muted">Expansion set (untouched)</span>
            <span className="font-mono text-xs text-fg">{tree.expanded.size === 0 ? "—" : [...tree.expanded].join(", ")}</span>
          </Card>
        </>
      }
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <Tree aria-label="Files" tree={tree} />
        </Card>
      }
      footer={<CodeBlock code={FILTER_CODE} />}
      stageClassName="items-start"
    />
  );
}

/* ────────────────────────────────────────────────────────────────────── reorder */

const REORDER_SEED: readonly TreeNode<string>[] = [
  {
    id: "design",
    label: "Design",
    children: [
      { id: "brand", label: "Brand" },
      { id: "tokens", label: "Tokens" },
    ],
  },
  {
    id: "eng",
    label: "Engineering",
    children: [
      { id: "web", label: "Web" },
      { id: "mobile", label: "Mobile" },
    ],
  },
  { id: "ops", label: "Operations" },
];

const REORDER_CODE = `const [nodes, setNodes] = React.useState([
  { id: "design", label: "Design", children: [{ id: "brand", label: "Brand" }] },
  { id: "eng", label: "Engineering", children: [{ id: "web", label: "Web" }] },
  { id: "ops", label: "Operations" },
]);

const tree = useTree({
  nodes,
  // The hook VALIDATES and reports; you apply. \`applyTreeMove\` is pure and exported,
  // because your data is yours — there is no shadow tree to disagree with it.
  reorder: {
    onMove: (move) => setNodes((n) => applyTreeMove(n, move)),

    // an extra veto, layered ON TOP of the structural rules the hook always applies
    // (into its own subtree, into an unfetched branch, either end disabled, a no-op)
    canMove: (move) => move.target !== "ops",
  },
});

<Tree aria-label="Teams" tree={tree} />

// Drag the whole row, or move without a pointer at all:
//   Alt+↑ / Alt+↓   before / after the previous / next sibling
//   Alt+←           outdent, to after the parent
//   Alt+→           indent, as the last child of the previous sibling
// Alt, NOT Ctrl: Ctrl+↑↓ is Mission Control on macOS and never reaches the page.`;

function ReorderStory() {
  const [nodes, setNodes] = React.useState(REORDER_SEED);
  const [log, setLog] = React.useState<readonly string[]>([]);
  const [guard, setGuard] = React.useState(false);

  const tree = useTree({
    nodes,
    defaultExpanded: ["design", "eng"],
    reorder: {
      onMove: (move) => {
        setNodes((current) => applyTreeMove(current, move));
        setLog((entries) => [`${move.id} → ${move.position} ${move.target}`, ...entries].slice(0, 4));
      },
      // Layered on top of the structural rules, never replacing them.
      canMove: guard ? (move) => move.target !== "ops" : undefined,
    },
  });

  return (
    <StoryPlayground
      title="Reorder, by pointer or by keyboard"
      description="Drag a row: the top and bottom quarters mean “before” and “after”, the middle half means “into”, and hovering a closed folder for a moment opens it. Now try to drag Design onto Brand — its own child. No indicator appears and the drop does nothing, because that move would detach the subtree from the tree entirely; it is the one refusal worth demonstrating rather than describing. Everything here also works from the keyboard with Alt+arrows, announced once per committed move."
      controls={
        <>
          <ControlToggle label="Veto drops onto Operations" checked={guard} onChange={setGuard} hint="A caller `canMove`, layered on the structural rules." />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setNodes(REORDER_SEED);
              setLog([]);
            }}
          >
            Reset
          </Button>
          <Card variant="subtle" padding="sm" className="flex flex-col gap-1">
            <span className="text-xs text-fg-muted">Moves applied</span>
            {log.length === 0 ? (
              <span className="text-xs text-fg-subtle">none yet</span>
            ) : (
              log.map((entry) => (
                <span key={entry} className="font-mono text-xs text-fg">
                  {entry}
                </span>
              ))
            )}
          </Card>
        </>
      }
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <Tree aria-label="Teams" tree={tree} />
        </Card>
      }
      footer={<CodeBlock code={REORDER_CODE} />}
      stageClassName="items-start"
    />
  );
}
