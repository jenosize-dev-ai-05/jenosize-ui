import * as React from "react";

import {
  applyTreeMove,
  attachChildren,
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Tree,
  useTree,
  type TreeDragHandle,
  type TreeGuide,
  type TreeNode,
  type TreeSelectionMode,
  type TreeSize,
} from "../../src";
import { FileIcon, FolderIcon, ImageIcon, SearchIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ─────────────────────────────────────────────────────────────────────── page */

const TREE_LABELS_NOTE =
  "Seven strings, and the two that matter most are drag announcements: `moved` receives the raw `child`/`before`/`after` union rather than an English preposition, so a language that puts the target first can still build a correct sentence.";

const TREE_LABELS_CODE = `import { JenosizeUIProvider, Tree } from "jenosize-ui";

<JenosizeUIProvider
  labels={{
    tree: {
      retry: "ลองใหม่",
      loadError: "โหลดไม่สำเร็จ",
      noMatches: (c) => \`ไม่พบ “\${c.query}”\`,
      // \`position\` is the RAW union ("child" | "before" | "after"), never a preposition —
      // an English word here would be untranslatable by design.
      moved: (c) => \`ย้าย \${c.name} ไปที่ \${c.target}\`,
      movedRoot: (c) => \`ย้าย \${c.name} ไปที่ระดับบนสุด\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* \`emptyMessage\` is a CONTENT prop as well as a key: the prop wins, the key is its default. */}
<Tree items={items} emptyMessage="ไม่มีรายการ" labels={{ retry: "ลองใหม่" }} />`;

export function TreePage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Tree"
        description="A content hierarchy — file browsers, org charts, nested category pickers, permission trees. The one component in the library that claims role=tree, which is why it owes the whole APG keyboard model. Depth is structural: a real <ul role=group> per level."
        importLine='import { Tree, useTree } from "jenosize-ui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category title="Stories" description="The component doing its actual job. Each one is live, and each shows the source that reproduces it." />
        <FileBrowserStory />
        <PermissionsStory />
        <OrgChartStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          title="Behaviour"
          description="The things a variant grid never shows — what the component does under real conditions, driven rather than described."
        />
        <EmptyStory />
        <AsyncStory />
        <FilterStory />
        <ReorderStory />
        <OverflowStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Reference"
          description="Every size × guide × selection, and every row state. Toggle the theme on each block — all of it is owed in light AND dark."
        />
        <StatesReference />
        <MatrixReference />
      </section>
      <LabelsBlock note={TREE_LABELS_NOTE} code={TREE_LABELS_CODE} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── kitchen sink */

const SIZES: TreeSize[] = ["md", "lg"];
const GUIDES: TreeGuide[] = ["line", "dot", "none"];
const SELECTIONS: TreeSelectionMode[] = ["none", "single", "multiple"];

/* The demo hierarchy. Three levels, one EMPTY branch (`children: []`) and one unfetched branch
 * (`hasChildren: true`), because those two are the cases a flat "does it have children" reading gets
 * wrong — and a reader has to be able to see the difference.
 *
 * Slots are HERE and not only in the stories: `leading`/`trailing` are how a real tree row is composed,
 * and a kitchen sink whose rows are bare labels teaches a tree that does not exist. Both are on the
 * node (they are data, not view props), which is why they have no control beside `size`/`guide` —
 * the function form on a folder is the thing to notice, and it needs no toggle to be visible. */
const FOLDER = (state: { expanded: boolean }) => (state.expanded ? <FolderIcon /> : <FolderIcon />);

const NODES: readonly TreeNode<string>[] = [
  {
    id: "src",
    label: "src",
    leading: FOLDER,
    trailing: (
      <Badge seamless shape="pill" size="sm">
        3
      </Badge>
    ),
    children: [
      {
        id: "components",
        label: "components",
        leading: FOLDER,
        trailing: (
          <Badge seamless shape="pill" size="sm">
            2
          </Badge>
        ),
        children: [
          { id: "button", label: "Button.tsx", leading: <FileIcon /> },
          { id: "input", label: "Input.tsx", leading: <FileIcon /> },
        ],
      },
      { id: "lib", label: "lib", leading: FOLDER, children: [{ id: "cn", label: "cn.ts", leading: <FileIcon /> }] },
      { id: "index", label: "index.ts", leading: <FileIcon /> },
    ],
  },
  { id: "dist", label: "dist", leading: FOLDER, hasChildren: true },
  { id: "scratch", label: "scratch", leading: FOLDER, children: [] },
  { id: "readme", label: "README.md", leading: <FileIcon /> },
  { id: "lockfile", label: "pnpm-lock.yaml", leading: <FileIcon />, disabled: true },
];

/* Inlined in the snippet below rather than referenced, because `snippet:check` requires shown code to
 * name only symbols the reader can see — `nodes={NODES}` would be a page-local const. */
const NODES_SOURCE = `// \`leading\` may be a NODE or a function of the row's live state — which is how a folder
// opens and closes without the component ever assuming that a branch is a folder.
const FOLDER = (state) => (state.expanded ? <FolderIcon /> : <FolderIcon />);

const NODES = [
  {
    id: "src",
    label: "src",
    leading: FOLDER,
    // a count chip: \`seamless\` derives its fill from the row's inherited text colour,
    // so it tracks idle / hover / selected with no context threaded to it
    trailing: <Badge seamless shape="pill" size="sm">3</Badge>,
    children: [
      { id: "components", label: "components", leading: FOLDER, children: [{ id: "button", label: "Button.tsx", leading: <FileIcon /> }] },
      { id: "index", label: "index.ts", leading: <FileIcon /> },
    ],
  },

  // \`hasChildren\` with no \`children\` — a branch that has not been fetched yet
  { id: "dist", label: "dist", leading: FOLDER, hasChildren: true },

  // \`children: []\` — an EMPTY branch. It keeps its chevron and opens to \`emptyMessage\`.
  { id: "scratch", label: "scratch", leading: FOLDER, children: [] },

  { id: "readme", label: "README.md", leading: <FileIcon /> },
  { id: "lockfile", label: "pnpm-lock.yaml", leading: <FileIcon />, disabled: true },
];`;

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
        description="Every presentational prop, live. Rows are composed the way a real tree's are — a `leading` glyph that is a FUNCTION of the row's state on every folder, and a `trailing` count chip on two of them. Switch `guide` and watch the chevrons and labels hold their column; all three share the same 20px indent and the same axis. Turn on multiple selection and select two siblings: the rows are 2px apart and rounded, so a run of selected rows still has visible boundaries. Expand `scratch` for the empty-branch message; `dist` is a branch whose children have not been fetched, so it opens to nothing until the lazy-loading story below."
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
      description="A branch fetches on FIRST expand. Collapse and reopen: no second request. Turn on “next fetch fails”, expand a region, and recover with Retry — re-expanding a broken branch deliberately does nothing, because a user who reopens a folder should not silently spend a request. Then press Expand all: every unfetched region fires at once and opens onto its own skeleton, so the counter jumps by one per branch. ONE wave, not a cascade — the `-db` branches that arrive are not chased, so press it again to take the next level. It closes nothing (a loading branch keeps its skeleton, a broken one keeps its Retry row) and it never re-requests a failure, because `retryLoad` is the only way back from one."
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
                /* Collapse too, and it is not cosmetic. Expansion deliberately SURVIVES a data reload
                   (ids that still exist stay open), so putting the unfetched regions back while their
                   rows stayed open left three branches reporting `aria-expanded="true"` over children
                   that no longer existed. A "start over" button owes the view the same reset it gives
                   the data. */
                tree.collapseAll();
              }}
            >
              Reset
            </Button>
          </div>
          <Card variant="subtle" padding="sm" className="flex items-center justify-between">
            <span className="text-sm text-tertiary">Fetches fired</span>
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

<Input value={query} onChange={setQuery} leading={<SearchIcon />} placeholder="Filter files" />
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
          <Input
            aria-label="Filter files"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter files"
            leading={<SearchIcon />}
          />
          <ControlToggle label="Match on id" checked={byId} onChange={setById} hint="A custom `match`, for labels the default cannot read." />
          <Card variant="subtle" padding="sm" className="flex flex-col gap-1">
            <span className="text-xs text-tertiary">Matched</span>
            <span className="font-mono text-xs text-primary">{tree.matches.size === 0 ? "—" : [...tree.matches].join(", ")}</span>
            <span className="mt-1 text-xs text-tertiary">Expansion set (untouched)</span>
            <span className="font-mono text-xs text-primary">{tree.expanded.size === 0 ? "—" : [...tree.expanded].join(", ")}</span>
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

/* `Brand` is `children: []` — an EMPTY BRANCH, not a leaf, and that distinction is the whole reason
 * this seed reads honestly. A leaf reports `canHaveChildren: false`, so its middle band collapses to
 * before/after and nothing can ever be dropped INTO it: correct for a file, and indistinguishable
 * from a bug when every row in the demo happens to be one. An empty branch accepts a drop and opens
 * to `emptyMessage` until something lands in it. */
const REORDER_SEED: readonly TreeNode<string>[] = [
  {
    id: "design",
    label: "Design",
    children: [
      { id: "brand", label: "Brand", children: [] },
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

const HANDLES: TreeDragHandle[] = ["row", "grip"];

/** Serialized from the SAME `handle` the preview renders from, so the two cannot drift. */
function buildReorderCode(handle: TreeDragHandle): string {
  const handleLine = handle === "row" ? "" : `\n    // only the grip drags; the row is left to selection and activation\n    handle: "grip",\n`;
  return `const [nodes, setNodes] = React.useState([
  // \`children: []\` is an empty BRANCH — it accepts a drop. A leaf (no \`children\`
  // at all, like Tokens) never can: there is no position inside a file to mean.
  { id: "design", label: "Design", children: [
    { id: "brand", label: "Brand", children: [] },
    { id: "tokens", label: "Tokens" },
  ] },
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
${handleLine}  },
});

<Tree aria-label="Teams" tree={tree} />

// Drag the whole row, or move without a pointer at all:
//   Alt+↑ / Alt+↓   before / after the previous / next sibling
//   Alt+←           outdent, to after the parent
//   Alt+→           indent, as the last child of the previous sibling
// Alt, NOT Ctrl: Ctrl+↑↓ is Mission Control on macOS and never reaches the page.`;
}

function ReorderStory() {
  const [nodes, setNodes] = React.useState(REORDER_SEED);
  const [log, setLog] = React.useState<readonly string[]>([]);
  const [guard, setGuard] = React.useState(false);
  const [handle, setHandle] = React.useState<TreeDragHandle>("row");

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
      handle,
    },
  });

  return (
    <StoryPlayground
      title="Reorder, by pointer or by keyboard"
      description="Drag a row: the top and bottom quarters mean “before” and “after”, the middle half means “into”, and hovering a closed folder for a moment opens it. Brand is an empty branch, so it accepts a drop; Tokens is a leaf and can only be a before/after target — there is no position inside a file to mean. Now try to drag Design onto Brand — its own child. No indicator appears and the drop does nothing, because that move would detach the subtree from the tree entirely; it is the one refusal worth demonstrating rather than describing. Everything here also works from the keyboard with Alt+arrows, announced once per committed move. Switch `handle` to see what each member owns: under `row` the whole box drags and the grab CURSOR is the affordance — no grip glyph, because a mark inside a box that drags from anywhere points at the one spot that is no more draggable than the rest; under `grip` the glyph appears, is the only thing that starts a drag, and the row goes back to selection and activation."
      controls={
        <>
          <ControlSelect label="Handle" value={handle} options={HANDLES} onChange={setHandle} />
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
            <span className="text-xs text-tertiary">Moves applied</span>
            {log.length === 0 ? (
              <span className="text-xs text-quaternary">none yet</span>
            ) : (
              log.map((entry) => (
                <span key={entry} className="font-mono text-xs text-primary">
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
      footer={<CodeBlock code={buildReorderCode(handle)} />}
      stageClassName="items-start"
    />
  );
}

/* ══════════════════════════════════════════════════════════════════ stories ══ */

/* ─────────────────────────────────────────────────────────────── file browser */

const FILE_TREE: readonly TreeNode<string>[] = [
  {
    id: "docs",
    label: "Documents",
    leading: (state) => (state.expanded ? <FolderIcon /> : <FolderIcon />),
    children: [
      { id: "brief", label: "Q3 brief.pdf", leading: <FileIcon /> },
      { id: "budget", label: "budget.xlsx", leading: <FileIcon /> },
      {
        id: "assets",
        label: "Assets",
        leading: (state) => (state.expanded ? <FolderIcon /> : <FolderIcon />),
        children: [
          { id: "hero", label: "hero.png", leading: <ImageIcon /> },
          { id: "logo", label: "logo.svg", leading: <ImageIcon /> },
        ],
      },
    ],
  },
  { id: "readme", label: "README.md", leading: <FileIcon /> },
];

const FILE_BROWSER_CODE = `const NODES = [
  {
    id: "docs",
    label: "Documents",

    // A slot may be a FUNCTION of the row's live state — which is how the folder
    // glyph opens without the component ever guessing that a branch is a folder.
    leading: (state) => (state.expanded ? <FolderIcon /> : <FolderIcon />),

    children: [
      { id: "brief", label: "Q3 brief.pdf", leading: <FileIcon /> },
      { id: "budget", label: "budget.xlsx", leading: <FileIcon /> },
    ],
  },
  { id: "readme", label: "README.md", leading: <FileIcon /> },
];

const [opened, setOpened] = React.useState(null);

const tree = useTree({
  nodes: NODES,
  selection: "single",

  // Selection and ACTIVATION are different events. A click selects; a second click
  // on the row you are already on activates — which is what opens the file.
  onActivate: (node) => setOpened(node),
});

<Tree aria-label="Files" tree={tree} />`;

function FileBrowserStory() {
  const [opened, setOpened] = React.useState<TreeNode<string> | null>(null);
  const tree = useTree({
    nodes: FILE_TREE,
    selection: "single",
    defaultExpanded: ["docs"],
    onActivate: (node) => setOpened(node),
  });

  return (
    <StoryPlayground
      title="A file browser"
      description="The folder glyph opens and closes because `leading` may be a function of the row's state — the component never assumes a branch is a folder. Single selection, and a SECOND click on the row you are already on activates it: selection says “this is the one I mean”, activation says “do the thing”. They are different events and both exist."
      controls={
        <Card variant="subtle" padding="sm" className="flex flex-col gap-1">
          <span className="text-xs text-tertiary">Activated (onActivate)</span>
          {opened === null ? (
            <span className="text-xs text-quaternary">click a row twice</span>
          ) : (
            <>
              <span className="text-sm font-medium text-primary">{opened.label}</span>
              <span className="font-mono text-xs text-tertiary">{opened.id}</span>
            </>
          )}
        </Card>
      }
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <Tree aria-label="Files" tree={tree} />
        </Card>
      }
      footer={<CodeBlock code={FILE_BROWSER_CODE} />}
      stageClassName="items-start"
    />
  );
}

/* ──────────────────────────────────────────────────────────────── permissions */

const PERMISSION_TREE: readonly TreeNode<string>[] = [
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
  {
    id: "people",
    label: "People",
    children: [
      { id: "people.read", label: "Read" },
      { id: "people.invite", label: "Invite" },
    ],
  },
  { id: "audit", label: "Audit log", hasChildren: true },
];

const PERMISSIONS_CODE = `const NODES = [
  {
    id: "billing",
    label: "Billing",
    children: [
      { id: "invoices", label: "Invoices", children: [{ id: "invoices.read", label: "Read" }] },
      { id: "plans", label: "Plans" },
    ],
  },
  { id: "people", label: "People", children: [{ id: "people.read", label: "Read" }] },

  // unfetched: check it and the CLAIM is stored anyway — its children will
  // arrive already checked, which is the whole point of storing the branch id
  { id: "audit", label: "Audit log", hasChildren: true },
];

const tree = useTree({
  nodes: NODES,
  selection: "multiple",

  // Cascading tri-state. Ignored unless selection is "multiple" — and cascade is
  // DERIVED from this one knob, never a second prop that could contradict it.
  checkboxes: true,
});

<Tree aria-label="Permissions" tree={tree} />

// \`selected\` holds SUBTREE CLAIMS: a checked branch id means the whole subtree,
// so children that arrive later inherit for free — no fetch on click, and it
// survives a reload. THIS is what a form submits.
form.set("permissions", [...tree.selected]);

// \`checkedLeaves\` is the derived view for when you need concrete leaves. It only
// ever sees LOADED nodes, which is exactly why it is not the thing you submit.
console.log([...tree.checkedLeaves]);`;

function PermissionsStory() {
  const tree = useTree({
    nodes: PERMISSION_TREE,
    selection: "multiple",
    checkboxes: true,
    defaultExpanded: ["billing", "invoices", "people"],
    defaultSelected: ["invoices.read"],
  });

  return (
    <StoryPlayground
      title="Permissions, and what the cascade actually stores"
      description="Check `Billing` and watch every descendant go checked while the stored set stays a single id. Then uncheck one leaf underneath it: the claim EXPLODES into its siblings, so everything still checked stays checked and nothing is claimed that shouldn't be. The two readouts are the whole model made visible — and note that checking every child never auto-adds the parent, because that would silently turn a leaf selection into a claim that swallows children added later."
      controls={
        <>
          <Card variant="subtle" padding="sm" className="flex flex-col gap-1">
            <span className="text-xs text-tertiary">selected — subtree claims, submit THIS</span>
            <span className="font-mono text-xs text-primary">{tree.selected.size === 0 ? "—" : [...tree.selected].join(", ")}</span>
          </Card>
          <Card variant="subtle" padding="sm" className="flex flex-col gap-1">
            <span className="text-xs text-tertiary">checkedLeaves — derived, LOADED only</span>
            <span className="font-mono text-xs text-primary">{tree.checkedLeaves.size === 0 ? "—" : [...tree.checkedLeaves].join(", ")}</span>
          </Card>
          <p className="text-xs text-tertiary">`Audit log` is unfetched. Check it and the claim is stored anyway — its children will arrive already checked.</p>
        </>
      }
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <Tree aria-label="Permissions" tree={tree} />
        </Card>
      }
      footer={<CodeBlock code={PERMISSIONS_CODE} />}
      stageClassName="items-start"
    />
  );
}

/* ────────────────────────────────────────────────────────────────── org chart */

const ORG_TREE: readonly TreeNode<string>[] = [
  {
    id: "ceo",
    label: "Amara Okafor",
    leading: <Avatar size="xxs" name="Amara Okafor" />,
    trailing: (
      <Badge seamless shape="pill" size="sm">
        12
      </Badge>
    ),
    children: [
      {
        id: "eng",
        label: "Ben Whitfield",
        leading: <Avatar size="xxs" name="Ben Whitfield" />,
        trailing: (
          <Badge seamless shape="pill" size="sm">
            7
          </Badge>
        ),
        children: [
          { id: "web", label: "Chloe Nakamura", leading: <Avatar size="xxs" name="Chloe Nakamura" /> },
          { id: "ios", label: "Diego Ferreira", leading: <Avatar size="xxs" name="Diego Ferreira" /> },
        ],
      },
      {
        id: "design",
        label: "Elin Sandberg",
        leading: <Avatar size="xxs" name="Elin Sandberg" />,
        trailing: (
          <Badge seamless shape="pill" size="sm">
            4
          </Badge>
        ),
        children: [{ id: "brand", label: "Farid Haddad", leading: <Avatar size="xxs" name="Farid Haddad" /> }],
      },
    ],
  },
];

const ORG_CHART_CODE = `const NODES = [
  {
    id: "ceo",
    label: "Amara Okafor",

    // The slots are the CALLER's nodes: we place and size them, we never restyle
    // them, and we never aria-hidden them — a count is real information.
    leading: <Avatar size="xxs" name="Amara Okafor" />,
    trailing: <Badge seamless shape="pill" size="sm">12</Badge>,

    children: [
      { id: "eng", label: "Ben Whitfield", leading: <Avatar size="xxs" name="Ben Whitfield" /> },
    ],
  },
];

const tree = useTree({ nodes: NODES, defaultExpanded: ["ceo"] });

<Tree aria-label="Reporting line" tree={tree} guide="dot" />

// A \`<Badge seamless>\` takes its colour from the INHERITED text colour, so the
// chip tracks the row — hover, selected, disabled — with no context and no props.
// The composed name runs together ("Amara Okafor12"), which is what \`ariaLabel\`
// on the node is for.`;

function OrgChartStory() {
  const tree = useTree({ nodes: ORG_TREE, defaultExpanded: ["ceo", "eng"] });

  return (
    <StoryPlayground
      title="An org chart, on the caller's own nodes"
      description="Avatars in `leading`, head-counts in `trailing`. Both are nodes the caller composed, so they own their own size and their own a11y — a `<Badge seamless>` derives its fill from the inherited text colour, which is how the chip tracks the row's state with no context threaded to it. Shown with `guide=dot`, where a nested LEAF carries its mark in the column a chevron would occupy — beside the item, and never on a branch, which already has a chevron there."
      controls={<p className="text-xs text-tertiary">Hover a row: the count chip follows the row's colour, because it inherits it.</p>}
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <Tree aria-label="Reporting line" tree={tree} guide="dot" />
        </Card>
      }
      footer={<CodeBlock code={ORG_CHART_CODE} />}
      stageClassName="items-start"
    />
  );
}

/* ══════════════════════════════════════════════════════════ behaviour (rest) ══ */

/* ─────────────────────────────────────────────────────────── empty / fallback */

const EMPTY_CASES = {
  "empty tree": [] as readonly TreeNode<string>[],
  "empty branch": [
    { id: "folder", label: "Empty folder", children: [] },
    { id: "sibling", label: "A file" },
  ] as readonly TreeNode<string>[],
  leaf: [
    { id: "folder", label: "Just a file" },
    { id: "sibling", label: "A file" },
  ] as readonly TreeNode<string>[],
  unfetched: [
    { id: "folder", label: "Not fetched yet", hasChildren: true },
    { id: "sibling", label: "A file" },
  ] as readonly TreeNode<string>[],
} satisfies Record<string, readonly TreeNode<string>[]>;

type EmptyCase = keyof typeof EMPTY_CASES;

const EMPTY_NOTES: Record<EmptyCase, string> = {
  "empty tree": "No nodes at all. `role=“tree”` is DROPPED — an empty tree is not a tree, and a childless one is an aria-required-children violation.",
  "empty branch": "`children: []` — a BRANCH. It keeps its chevron and opens to `emptyMessage`.",
  leaf: "`children: undefined` — a LEAF. No chevron, and no `aria-expanded` at all.",
  unfetched: "`hasChildren: true`, no `children` — a branch nobody has fetched. Chevron, and `loadChildren` fires on first expand.",
};

const EMPTY_CODE = `// The distinction the whole node model exists for:
//
//   isBranch = hasChildren ?? children != null

{ id: "folder", label: "Empty folder",   children: [] }          // BRANCH — opens to emptyMessage
{ id: "folder", label: "Just a file"                  }          // LEAF   — no chevron at all
{ id: "folder", label: "Not fetched",    hasChildren: true }     // BRANCH — fetches on first expand

// Conflating the first two is a real bug the Table tree shipped once: a folder
// whose fetch resolved to nothing rendered as a file, and a user who had checked
// it could never tell.

<Tree aria-label="Files" tree={tree} emptyMessage="Nothing in here" />`;

function EmptyStory() {
  const [which, setWhich] = React.useState<EmptyCase>("empty branch");
  const tree = useTree({ nodes: EMPTY_CASES[which], defaultExpanded: ["folder"] });

  return (
    <StoryPlayground
      title="Empty branch vs leaf vs unfetched"
      description="Three states a single “does it have children” reading gets wrong, and one of them is an empty TREE. Switch between them and watch the chevron: an empty branch keeps one and opens to the message, a leaf has none, and an unfetched branch has one that has never been opened."
      controls={
        <>
          <ControlSelect label="Case" value={which} options={Object.keys(EMPTY_CASES) as EmptyCase[]} onChange={setWhich} />
          <Card variant="subtle" padding="sm">
            <p className="text-xs text-tertiary">{EMPTY_NOTES[which]}</p>
          </Card>
        </>
      }
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <Tree aria-label="Files" tree={tree} emptyMessage="Nothing in here" />
        </Card>
      }
      footer={<CodeBlock code={EMPTY_CODE} />}
      stageClassName="items-start"
    />
  );
}

/* ─────────────────────────────────────────────────────────── overflow / scale */

const LONG_LABEL = "an-extremely-long-unbreakable-filename-that-cannot-wrap-anywhere.tsx";

/** 500 nodes across 3 levels — the documented soft ceiling, so the scroll behaviour is visible. */
function makeManyNodes(): readonly TreeNode<string>[] {
  return Array.from({ length: 20 }, (_, group) => ({
    id: `g${group}`,
    label: `Group ${group + 1}`,
    children: Array.from({ length: 4 }, (_, mid) => ({
      id: `g${group}-m${mid}`,
      label: `Section ${mid + 1}`,
      children: Array.from({ length: 5 }, (_, leaf) => ({ id: `g${group}-m${mid}-l${leaf}`, label: `Item ${leaf + 1}` })),
    })),
  }));
}

const MANY = makeManyNodes();

const DEEP: readonly TreeNode<string>[] = [
  {
    id: "d0",
    label: LONG_LABEL,
    children: [{ id: "d1", label: LONG_LABEL, children: [{ id: "d2", label: LONG_LABEL, children: [{ id: "d3", label: LONG_LABEL }] }] }],
  },
];

const OVERFLOW_CODE = `// A row TRUNCATES rather than wrapping, at every depth — the label is
// \`min-w-0 flex-1 truncate\`, so the indent keeps working and the chevron
// never gets pushed off the left edge.
const NODES = [
  {
    id: "d0",
    label: "an-extremely-long-unbreakable-filename-that-cannot-wrap-anywhere.tsx",
    children: [{ id: "d1", label: "an-extremely-long-unbreakable-filename.tsx" }],
  },
];

const tree = useTree({ nodes: NODES });

{/* the scroll belongs to a WRAPPER, never to the tree itself */}
<div className="max-h-80 overflow-y-auto">
  <Tree aria-label="Files" tree={tree} />
</div>

// No virtualization in v1. The soft ceiling is ~1-2k VISIBLE nodes, which is
// what "a file browser" and "a permission tree" actually need. Every LOADED
// subtree is in the DOM whether expanded or not — that is what buys a collapse
// animation in both directions, and it is the cost that sets the ceiling.`;

function OverflowStory() {
  const [scale, setScale] = React.useState<"long labels" | "500 nodes">("long labels");
  const tree = useTree({
    nodes: scale === "long labels" ? DEEP : MANY,
    defaultExpanded: scale === "long labels" ? ["d0", "d1", "d2"] : ["g0", "g0-m0"],
  });

  return (
    <StoryPlayground
      title="Long labels, and 500 nodes"
      description="A row truncates rather than wrapping, at every depth — so the indent keeps working and the chevron never gets pushed off the edge. Then switch to 500 nodes: the scroll belongs to a wrapper, not to the tree, and arrowing past the viewport edge scrolls the focused row into view with `block: “nearest”` rather than yanking the list to centre it."
      controls={
        <>
          <ControlSelect label="Scale" value={scale} options={["long labels", "500 nodes"]} onChange={setScale} />
          <Card variant="subtle" padding="sm">
            <p className="text-xs text-tertiary">
              No virtualization in v1 — the documented soft ceiling is ~1&ndash;2k visible nodes. Tab in and hold ↓ to see the scroll follow focus.
            </p>
          </Card>
        </>
      }
      preview={
        <Card variant="outlined" padding="sm" className="w-full min-w-0">
          <div className="max-h-80 overflow-y-auto">
            <Tree aria-label="Files" tree={tree} />
          </div>
        </Card>
      }
      footer={<CodeBlock code={OVERFLOW_CODE} />}
      stageClassName="items-start"
    />
  );
}

/* ═════════════════════════════════════════════════════════════════ reference ══ */

const STATE_NODES: readonly TreeNode<string>[] = [
  { id: "idle", label: "Idle" },
  { id: "hover", label: "Hover me" },
  { id: "focus", label: "Tab to me" },
  { id: "selected", label: "Selected" },
  { id: "disabled", label: "Disabled", disabled: true },
  { id: "branch", label: "Expanded branch", children: [{ id: "child", label: "A child" }] },
];

const STATES_CODE = `<Tree aria-label="Row states" tree={useTree({
  nodes: [
    { id: "idle", label: "Idle" },
    { id: "selected", label: "Selected" },
    { id: "disabled", label: "Disabled", disabled: true },
    { id: "branch", label: "Expanded branch", children: [{ id: "child", label: "A child" }] },
  ],
  selection: "single",
  defaultSelected: ["selected"],
  defaultExpanded: ["branch"],
})} />

// Hover a SELECTED row: it deepens its own tint rather than taking the ghost
// wash. \`background-color\` holds one value, so a translucent wash would replace
// the brand fill and composite over the card instead — and the selection would
// vanish under the cursor, which is the UUI table bug this library refused.`;

function StatesReference() {
  const tree = useTree({ nodes: STATE_NODES, selection: "single", defaultSelected: ["selected"], defaultExpanded: ["branch"] });
  return (
    <ExampleBlock
      title="Row states"
      description="Idle, hover, focus-visible, selected, selected + hover, disabled, expanded. Hover the selected row: three visibly distinct fills, measured rather than eyeballed."
      code={STATES_CODE}
    >
      <Card variant="outlined" padding="sm" className="w-full min-w-0 sm:max-w-sm">
        <Tree aria-label="Row states" tree={tree} />
      </Card>
    </ExampleBlock>
  );
}

const MATRIX_NODES: readonly TreeNode<string>[] = [
  { id: "a", label: "Alpha", children: [{ id: "a1", label: "Alpha one", children: [{ id: "a2", label: "Deep" }] }] },
  { id: "b", label: "Bravo" },
];

const MATRIX_CODE = `{/* line — a continuous hairline down the level */}
<Tree aria-label="Files" tree={tree} guide="line" />

{/* dot — one mark per nested row, on the SAME axis, in the row's own colour */}
<Tree aria-label="Files" tree={tree} guide="dot" />

{/* none — the indent alone carries the nesting */}
<Tree aria-label="Files" tree={tree} guide="none" />

{/* sm (32px rows) and md (36px, the default) share the 20px ladder */}
<Tree aria-label="Files" tree={tree} size="sm" />`;

/** One cell of the size × guide matrix. */
function MatrixCell({ size, guide }: { size: TreeSize; guide: TreeGuide }) {
  const tree = useTree({ nodes: MATRIX_NODES, defaultExpanded: ["a", "a1"] });
  return (
    <div className="flex w-full flex-col gap-2">
      <p className="font-mono text-xs text-tertiary">
        size={size} · guide={guide}
      </p>
      <Card variant="outlined" padding="sm">
        <Tree aria-label={`Files ${size} ${guide}`} tree={tree} size={size} guide={guide} />
      </Card>
    </div>
  );
}

function MatrixReference() {
  return (
    <ExampleBlock
      title="Size × guide"
      description="All six combinations. Switching `guide` moves no chevron and no label by a pixel — every row's content starts at 6/26/46 (md) or 8/28/48 (lg), identical across all three, because depth is padding on the row and the guide draws inside it."
      code={MATRIX_CODE}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {(["md", "lg"] as TreeSize[]).flatMap((size) => GUIDES.map((guide) => <MatrixCell key={`${size}-${guide}`} size={size} guide={guide} />))}
      </div>
    </ExampleBlock>
  );
}
