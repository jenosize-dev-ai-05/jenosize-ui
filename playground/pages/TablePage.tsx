import * as React from "react";

import { Avatar, Badge, Button, Indicator, Table, useTable, type TableColumns, type TableSize, type TableTreatment } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* Shared story shell — copied from AvatarPage (it is deliberately per-page, not a shared export). */
function StoryPlayground({
  title,
  description,
  preview,
  controls,
  footer,
}: {
  title: string;
  description: React.ReactNode;
  preview: React.ReactNode;
  controls: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

function Category({ title, description }: { title: string; description: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border pb-3">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      <p className="text-sm text-fg-muted">{description}</p>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── data */

interface Member {
  id: string;
  name: string;
  email: string;
  status: "active" | "invited" | "archived";
  role: "Admin" | "Member" | "Viewer";
  seats: number;
}

const STATUS_TONE = { active: "success", invited: "warning", archived: "neutral" } as const;
const NAMES = [
  "Olivia Rhye",
  "Phoenix Baker",
  "Lana Steiner",
  "Demi Wilkinson",
  "Candice Wu",
  "Natali Craig",
  "Drew Cano",
  "Orlando Diggs",
  "Andi Lane",
  "Kate Morrison",
  "Koray Okumus",
  "Eva Bond",
];
const STATUSES = ["active", "invited", "archived"] as const;
const ROLES = ["Admin", "Member", "Viewer"] as const;

function makeMembers(count: number): Member[] {
  return Array.from({ length: count }, (_, i) => {
    const name = NAMES[i % NAMES.length]!;
    return {
      id: String(i + 1),
      name: i < NAMES.length ? name : `${name} ${Math.floor(i / NAMES.length) + 1}`,
      email: `${name.split(" ", 1)[0]!.toLowerCase()}${i}@untitledui.com`,
      status: STATUSES[i % 3]!,
      role: ROLES[i % 3]!,
      seats: (i % 9) + 1,
    };
  });
}

const MEMBERS = makeMembers(48);

const MEMBER_COLUMNS: TableColumns<Member, "name" | "status" | "role" | "email" | "seats"> = [
  {
    key: "name",
    header: "Name",
    sortable: true,
    grow: true,
    cardPriority: "primary",
    cell: (row) => (
      <span className="flex items-center gap-3">
        <Avatar size="sm" name={row.name} />
        <span className="min-w-0">
          <span className="block truncate font-medium text-fg">{row.name}</span>
          <span className="block truncate text-fg-muted">{row.email}</span>
        </span>
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    filter: { kind: "facet", label: "Status" },
    cell: (row) => (
      <Badge size="sm" shape="pill" color={STATUS_TONE[row.status]} leading={<Indicator color={STATUS_TONE[row.status]} />}>
        {row.status}
      </Badge>
    ),
  },
  { key: "role", header: "Role", sortable: true, filter: { kind: "facet", label: "Role" }, tooltip: "What this member can do in the workspace." },
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", sortable: true, align: "end", filter: { kind: "number", label: "Seats" } },
];

/* ─────────────────────────────────────────────────────────────── kitchen sink */

const SIZES: TableSize[] = ["sm", "md"];
const TREATMENTS: TableTreatment[] = ["divided", "striped"];
const SELECTIONS = ["none", "single", "multiple"] as const;
const ACTION_VARIANTS = ["icons", "links", "menu"] as const;

function buildTableCode(state: {
  size: TableSize;
  treatment: TableTreatment;
  selection: (typeof SELECTIONS)[number];
  actions: (typeof ACTION_VARIANTS)[number] | "none";
  toolbar: boolean;
  pagination: boolean;
  loading: boolean;
  empty: boolean;
}) {
  // Data is inlined, not referenced — a shown snippet must be copy-pasteable on its own
  // (`pnpm snippet:check` rejects a page-local const).
  const rows = state.empty
    ? "const rows = [];"
    : `const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia@untitledui.com", status: "active", role: "Admin", seats: 4 },
  { id: "2", name: "Phoenix Baker", email: "phoenix@untitledui.com", status: "invited", role: "Member", seats: 2 },
  { id: "3", name: "Lana Steiner", email: "lana@untitledui.com", status: "archived", role: "Viewer", seats: 7 },
];`;

  const lines = [
    "<Table",
    "  rows={rows}",
    "  getRowId={(r) => r.id}",
    `  columns={[
    { key: "name", header: "Name", sortable: true, grow: true },
    { key: "status", header: "Status", sortable: true, filter: { kind: "facet" },
      cell: (r) => <Badge size="sm" shape="pill">{r.status}</Badge> },
    { key: "role", header: "Role", sortable: true, filter: { kind: "facet" } },
    { key: "seats", header: "Seats", sortable: true, align: "end" },
  ]}`,
  ];
  if (state.size !== "md") lines.push(`  size="${state.size}"`);
  if (state.treatment !== "divided") lines.push(`  treatment="${state.treatment}"`);
  if (state.selection !== "none") lines.push(`  selection="${state.selection}"`);
  if (state.actions !== "none") {
    lines.push(`  rowActions={{
    variant: "${state.actions}",
    items: (r) => [
      { label: "Edit", onClick: () => {} },
      { label: "Delete", tone: "error", onClick: () => {},
        confirm: { title: \`Delete \${r.name}?\`, confirmLabel: "Delete" } },
    ],
  }}`);
  }
  if (state.toolbar) lines.push(`  toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}`);
  if (state.pagination) lines.push("  pagination");
  if (state.loading) lines.push("  loading");
  lines.push("/>");

  return `${rows}\n\n${lines.join("\n")}`;
}

/* ─────────────────────────────────────────────────────────────────────── page */

export function TablePage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Table"
        description="A data table: columns describe the shape, rows are your own objects. Sorting, filtering, selection and pagination work with no wiring — and the state invariants everyone gets wrong live in useTable, not in your page."
        importLine='import { Table, useTable } from "jenosizeui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category title="Stories" description="What the table is FOR — real screens first, then the behaviours a variant grid can never show." />
        <TeamRosterStory />
        <ApprovalsStory />
        <OrgTreeStory />
        <OrderDetailStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          title="Integrating with state"
          description="The bugs every hand-rolled table ships. Each one is handled once, inside useTable — these stories let you try to reproduce them."
        />
        <PageResetStory />
        <AsyncLifecycleStory />
        <ServerSideStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category title="Wide and narrow" description="Sticky header, pinned columns, banded headers, and the card stack a phone actually wants." />
        <WideStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category title="Reference" description="Every size, treatment and state. Toggle the theme on each block — all of it is owed in light AND dark." />
        <ReferenceGrid />
      </section>
    </div>
  );
}

function KitchenSink() {
  const [size, setSize] = React.useState<TableSize>("md");
  const [treatment, setTreatment] = React.useState<TableTreatment>("divided");
  const [selection, setSelection] = React.useState<(typeof SELECTIONS)[number]>("multiple");
  const [actions, setActions] = React.useState<(typeof ACTION_VARIANTS)[number] | "none">("icons");
  const [toolbar, setToolbar] = React.useState(true);
  const [pagination, setPagination] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [empty, setEmpty] = React.useState(false);
  const [stickyHeader, setSticky] = React.useState(false);

  const rows = empty ? [] : MEMBERS;

  return (
    <section className="flex flex-col gap-4">
      <Category title="Playground" description="Every prop, live, over 48 rows." />
      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <Table
            rows={rows}
            columns={MEMBER_COLUMNS}
            getRowId={(row) => row.id}
            size={size}
            treatment={treatment}
            selection={selection}
            title="Team members"
            badge={rows.length}
            description="Manage who has access to this workspace."
            caption="Team members"
            stickyHeader={stickyHeader}
            maxHeight={stickyHeader ? 420 : undefined}
            loading={loading}
            pagination={pagination}
            defaultPageSize={8}
            toolbar={toolbar ? { search: { placeholder: "Search members" }, columnVisibility: true } : undefined}
            bulkActions={[
              { label: "Archive", onClick: () => {} },
              { label: "Delete", tone: "error", onClick: () => {} },
            ]}
            rowActions={
              actions === "none"
                ? undefined
                : {
                    variant: actions,
                    items: (row) => [
                      { label: "Edit", onClick: () => {} },
                      { label: "Delete", tone: "error", onClick: () => {}, confirm: { title: `Delete ${row.name}?`, confirmLabel: "Delete" } },
                    ],
                  }
            }
          />
        </div>
        <ControlPanel>
          <ControlSelect label="Size" value={size} options={SIZES} onChange={setSize} />
          <ControlSelect label="Treatment" value={treatment} options={TREATMENTS} onChange={setTreatment} />
          <ControlSelect label="Selection" value={selection} options={SELECTIONS} onChange={setSelection} />
          <ControlSelect label="Row actions" value={actions} options={["none", ...ACTION_VARIANTS]} onChange={setActions} />
          <ControlToggle label="Toolbar" checked={toolbar} onChange={setToolbar} />
          <ControlToggle label="Pagination" checked={pagination} onChange={setPagination} />
          <ControlToggle label="Sticky header" checked={stickyHeader} onChange={setSticky} />
          <ControlToggle label="Loading" checked={loading} onChange={setLoading} />
          <ControlToggle label="Empty" checked={empty} onChange={setEmpty} />
        </ControlPanel>
      </div>
      <CodeBlock code={buildTableCode({ size, treatment, selection, actions, toolbar, pagination, loading, empty })} />
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────── the stories */

function TeamRosterStory() {
  const [variant, setVariant] = React.useState<"icons" | "links" | "menu">("icons");
  const [treatment, setTreatment] = React.useState<TableTreatment>("divided");

  return (
    <StoryPlayground
      title="Team roster — select, act in bulk, confirm"
      description="Tick rows and the toolbar is REPLACED in place by the bulk bar — same slot, same border, so nothing below it jumps. Escape clears. A destructive row action routes through one shared dialog, not one per row."
      preview={
        <Table
          rows={MEMBERS.slice(0, 8)}
          columns={MEMBER_COLUMNS}
          getRowId={(row) => row.id}
          treatment={treatment}
          selection="multiple"
          title="Team members"
          badge={8}
          toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}
          bulkActions={[
            { label: "Archive", onClick: () => {} },
            { label: "Delete", tone: "error", onClick: () => {} },
          ]}
          rowActions={{
            variant,
            items: (row) => [
              { label: "Edit", onClick: () => {} },
              {
                label: "Delete",
                tone: "error",
                onClick: () => {},
                confirm: { title: `Delete ${row.name}?`, description: "This cannot be undone.", confirmLabel: "Delete" },
              },
            ],
          }}
        />
      }
      controls={
        <>
          <ControlSelect label="Action style" value={variant} options={ACTION_VARIANTS} onChange={setVariant} />
          <ControlSelect label="Treatment" value={treatment} options={TREATMENTS} onChange={setTreatment} />
        </>
      }
      footer={
        <CodeBlock
          code={`const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia@untitledui.com", status: "active" },
  { id: "2", name: "Phoenix Baker", email: "phoenix@untitledui.com", status: "invited" },
];

<Table
  rows={rows}
  getRowId={(r) => r.id}
  columns={[
    { key: "name", header: "Name", sortable: true, grow: true },
    { key: "status", header: "Status", filter: { kind: "facet" } },
  ]}
  selection="multiple"
  title="Team members"
  badge={rows.length}
  toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}

  {/* replaces the toolbar in place once anything is ticked */}
  bulkActions={[
    { label: "Archive", onClick: (ids) => console.log(ids) },
    { label: "Delete", tone: "error", onClick: (ids) => console.log(ids) },
  ]}

  {/* confirm routes through ONE shared dialog for the whole table */}
  rowActions={{
    variant: "${variant}",
    items: (r) => [
      { label: "Edit", onClick: () => {} },
      { label: "Delete", tone: "error", onClick: () => {},
        confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.", confirmLabel: "Delete" } },
    ],
  }}
/>`}
        />
      }
    />
  );
}

function ApprovalsStory() {
  const [rows, setRows] = React.useState(() =>
    [
      { id: "a1", who: "Olivia Rhye", kind: "Annual leave", detail: "12–16 Aug · 5 days" },
      { id: "a2", who: "Phoenix Baker", kind: "Overtime", detail: "2 Aug · 3 hours" },
      { id: "a3", who: "Lana Steiner", kind: "Expense", detail: "28 Jul · ฿4,200" },
    ].slice()
  );

  const decide = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id));

  return (
    <ExampleBlock
      hero
      title="Approvals inbox — decide and the row leaves"
      description="Two icon actions with tooltips, a confirm on the destructive one, and an empty Callout waiting underneath. Approve or reject every row to see it."
      code={`const [rows, setRows] = useState([
  { id: "a1", who: "Olivia Rhye", kind: "Annual leave", detail: "12–16 Aug · 5 days" },
  { id: "a2", who: "Phoenix Baker", kind: "Overtime", detail: "2 Aug · 3 hours" },
]);

<Table
  rows={rows}
  getRowId={(r) => r.id}
  size="sm"
  title="Waiting on you"
  badge={rows.length}
  columns={[
    { key: "who", header: "Requester", grow: true },
    { key: "kind", header: "Type" },
    { key: "detail", header: "Detail" },
  ]}
  rowActions={{
    variant: "icons",
    items: (r) => [
      { label: "Approve", tone: "success", onClick: () => decide(r.id) },
      { label: "Reject", tone: "error", onClick: () => decide(r.id),
        confirm: { title: "Reject request?", confirmLabel: "Reject" } },
    ],
  }}
/>`}
    >
      <div className="w-full">
        <Table
          rows={rows}
          getRowId={(r) => r.id}
          size="sm"
          title="Waiting on you"
          badge={rows.length}
          columns={[
            { key: "who", header: "Requester", grow: true },
            { key: "kind", header: "Type" },
            { key: "detail", header: "Detail" },
          ]}
          rowActions={{
            variant: "icons",
            items: (r) => [
              { label: "Approve", tone: "success", onClick: () => decide(r.id) },
              {
                label: "Reject",
                tone: "error",
                onClick: () => decide(r.id),
                confirm: { title: "Reject request?", description: "The requester will be notified.", confirmLabel: "Reject" },
              },
            ],
          }}
        />
      </div>
    </ExampleBlock>
  );
}

interface Dept {
  id: string;
  name: string;
  head: string;
  headcount: number;
  children?: Dept[];
}

const DEPTS: Dept[] = [
  {
    id: "eng",
    name: "Engineering",
    head: "Olivia Rhye",
    headcount: 42,
    children: [
      {
        id: "eng-web",
        name: "Web",
        head: "Phoenix Baker",
        headcount: 18,
        children: [{ id: "eng-web-a", name: "Design systems", head: "Lana Steiner", headcount: 6 }],
      },
      { id: "eng-infra", name: "Infrastructure", head: "Drew Cano", headcount: 24 },
    ],
  },
  { id: "ops", name: "Operations", head: "Candice Wu", headcount: 11 },
  { id: "design", name: "Design", head: "Natali Craig", headcount: 9, children: [{ id: "design-brand", name: "Brand", head: "Andi Lane", headcount: 4 }] },
];

function OrgTreeStory() {
  return (
    <ExampleBlock
      title="Org tree — recursive children"
      description="The resolver returns { children } and the table handles indentation, chevrons, aria-level and role=treegrid. Depth comes from the traversal, never from a level field on your data."
      code={`const depts = [
  { id: "eng", name: "Engineering", head: "Olivia Rhye", headcount: 42, children: [
    { id: "eng-web", name: "Web", head: "Phoenix Baker", headcount: 18 },
  ]},
  { id: "ops", name: "Operations", head: "Candice Wu", headcount: 11 },
];

<Table
  rows={depts}
  getRowId={(d) => d.id}
  columns={[
    { key: "name", header: "Department", grow: true },
    { key: "head", header: "Head" },
    { key: "headcount", header: "People", align: "end" },
  ]}
  defaultExpanded={["eng"]}

  {/* a branch OR a detail panel — never both; the return type says so */}
  expansion={(d) => (d.children?.length ? { children: d.children } : null)}
/>`}
    >
      <div className="w-full">
        <Table
          rows={DEPTS}
          getRowId={(d) => d.id}
          columns={[
            { key: "name", header: "Department", grow: true },
            { key: "head", header: "Head" },
            { key: "headcount", header: "People", align: "end" },
          ]}
          expansion={(d) => (d.children?.length ? { children: d.children } : null)}
        />
      </div>
    </ExampleBlock>
  );
}

function OrderDetailStory() {
  const orders = [
    { id: "o1", ref: "#3021", customer: "Olivia Rhye", total: 248 },
    { id: "o2", ref: "#3022", customer: "Phoenix Baker", total: 1290 },
  ];
  return (
    <ExampleBlock
      title="Order lines — a detail panel"
      description="The SAME resolver, returning { detail } instead. A full-width row underneath, with a colSpan recomputed from the visible columns — so hiding a column never leaves it stale."
      code={`const orders = [
  { id: "o1", ref: "#3021", customer: "Olivia Rhye", total: 248 },
  { id: "o2", ref: "#3022", customer: "Phoenix Baker", total: 1290 },
];

<Table
  rows={orders}
  getRowId={(o) => o.id}
  columns={[
    { key: "ref", header: "Order" },
    { key: "customer", header: "Customer", grow: true },
    { key: "total", header: "Total", align: "end" },
  ]}
  expansion={(o) => ({
    detail: <div className="text-sm">Lines for {o.ref} would render here.</div>,
  })}
/>`}
    >
      <div className="w-full">
        <Table
          rows={orders}
          getRowId={(o) => o.id}
          columns={[
            { key: "ref", header: "Order" },
            { key: "customer", header: "Customer", grow: true },
            { key: "total", header: "Total", align: "end" },
          ]}
          expansion={(o) => ({ detail: <div className="text-sm text-fg-muted">Lines for {o.ref} would render here.</div> })}
        />
      </div>
    </ExampleBlock>
  );
}

/* ─────────────────────────────────────────────── state-integration stories */

function PageResetStory() {
  const table = useTable({
    rows: MEMBERS,
    columns: MEMBER_COLUMNS,
    getRowId: (row) => row.id,
    defaultPageSize: 5,
  });

  return (
    <StoryPlayground
      title="Filter narrows → the page comes back"
      description={
        <>
          Walk to page 8, then filter to <code className="rounded bg-bg-muted px-1">archived</code>. The page resets to 1 and the selection clears — because
          both describe a set that no longer exists. Then try sorting: the page is <em>preserved</em>, since re-ordering is not re-scoping.
        </>
      }
      preview={
        <Table
          table={table}
          rows={MEMBERS}
          columns={MEMBER_COLUMNS}
          getRowId={(row) => row.id}
          size="sm"
          selection="multiple"
          toolbar={{ search: { placeholder: "Search" } }}
          pagination
        />
      }
      controls={
        <div className="flex flex-col gap-3 text-sm">
          <Readout label="Page" value={`${table.page} of ${table.pageCount}`} />
          <Readout label="Rows after filter" value={String(table.totalRows)} />
          <Readout label="Selected" value={String(table.selection.size)} />
          <Readout label="Sort" value={table.sort ? `${table.sort.key} ${table.sort.dir}` : "none"} />
          <Button size="sm" variant="secondary" onClick={() => table.setPage(8)}>
            Jump to page 8
          </Button>
          <Button size="sm" variant="secondary" onClick={() => table.setFilter("status", { kind: "facet", values: ["archived"] })}>
            Filter to archived
          </Button>
          <Button size="sm" variant="secondary" onClick={table.clearFilters}>
            Clear filters
          </Button>
        </div>
      }
      footer={
        <CodeBlock
          code={`{/* Share one instance and the invariants apply to your own controls too. */}
const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  defaultPageSize: 5,
});

{/* filter → page 1 + selection cleared; sort → page preserved. You write none of it. */}
table.setFilter("status", { kind: "facet", values: ["archived"] });

<Table table={table} rows={rows} columns={columns} getRowId={(r) => r.id} selection="multiple" pagination />`}
        />
      }
    />
  );
}

type Phase = "loading" | "loaded" | "error" | "empty";
const PHASES: Phase[] = ["loading", "loaded", "error", "empty"];

function AsyncLifecycleStory() {
  const [phase, setPhase] = React.useState<Phase>("loading");

  return (
    <StoryPlayground
      title="Skeleton → data → error → retry"
      description="Step through the lifecycle. The header, toolbar and footer stay mounted the whole way, so the table's shape never jumps — skeleton rows match the real row height at each size. Neither reference ships a loading state at all."
      preview={
        <Table
          rows={phase === "loaded" ? MEMBERS.slice(0, 5) : []}
          columns={MEMBER_COLUMNS}
          getRowId={(row) => row.id}
          size="sm"
          title="Team members"
          loading={phase === "loading"}
          error={phase === "error" ? "Couldn't load members" : undefined}
          onRetry={() => setPhase("loading")}
          toolbar={{ search: true }}
          pagination
        />
      }
      controls={
        <>
          <ControlSelect label="Phase" value={phase} options={PHASES} onChange={setPhase} />
          <p className="text-sm text-fg-muted">
            Flip between <strong>loading</strong> and <strong>loaded</strong> and watch the row boxes: zero layout shift.
          </p>
        </>
      }
      footer={
        <CodeBlock
          code={`const { data, error, isLoading, refetch } = useMembers();

<Table
  rows={data ?? []}
  getRowId={(r) => r.id}
  columns={[
    { key: "name", header: "Name", grow: true },
    { key: "status", header: "Status" },
  ]}
  title="Team members"

  {/* the header/toolbar/footer stay mounted — only the body swaps */}
  loading={isLoading}
  error={error ? "Couldn't load members" : undefined}
  onRetry={refetch}
  pagination
/>`}
        />
      }
    />
  );
}

function ServerSideStory() {
  const PAGE_SIZE = 5;
  const [page, setPage] = React.useState(1);
  const [sort, setSort] = React.useState<{ key: "name" | "seats"; dir: "asc" | "desc" } | null>(null);

  // Stands in for a fetch: the "server" sorts and slices, we render exactly what comes back.
  const total = MEMBERS.length;
  const serverRows = React.useMemo(() => {
    const ordered = sort
      ? // The spread already copies, so this mutates nothing; `toSorted` would need ES2023 and the
        // project targets ES2021.
        // eslint-disable-next-line unicorn/no-array-sort
        [...MEMBERS].sort((a, b) => {
          const av = a[sort.key];
          const bv = b[sort.key];
          const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
          return sort.dir === "asc" ? cmp : -cmp;
        })
      : MEMBERS;
    return ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  }, [page, sort]);

  const table = useTable({
    rows: serverRows,
    columns: MEMBER_COLUMNS,
    getRowId: (row) => row.id,
    manual: true,
    rowCount: total,
    page,
    onPageChange: setPage,
    sort,
    onSortChange: (next) => setSort(next as typeof sort),
    pageSize: PAGE_SIZE,
  });

  return (
    <StoryPlayground
      title="Server-side — the same component, controlled"
      description="`manual` means we apply nothing: you receive the sort and page intent, fetch, and hand back 5 rows plus a rowCount. The clamp still protects you — if the total shrinks below your page, onPageChange fires rather than rendering a blank grid."
      preview={
        <Table
          table={table}
          rows={serverRows}
          columns={MEMBER_COLUMNS}
          getRowId={(row) => row.id}
          size="sm"
          title="Members"
          badge={total}
          manual
          rowCount={total}
          pagination="compact"
        />
      }
      controls={
        <div className="flex flex-col gap-3 text-sm">
          <Readout label="Requested page" value={`${page} of ${Math.ceil(total / PAGE_SIZE)}`} />
          <Readout label="Rows received" value={String(serverRows.length)} />
          <Readout label="Sort sent to server" value={sort ? `${sort.key} ${sort.dir}` : "none"} />
        </div>
      }
      footer={
        <CodeBlock
          code={`const [page, setPage] = useState(1);
const [sort, setSort] = useState(null);
const { rows, total } = useMembers({ page, sort, pageSize: 5 });

const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  manual: true,        {/* we sort/paginate nothing — you do */}
  rowCount: total,
  page, onPageChange: setPage,
  sort, onSortChange: setSort,
  pageSize: 5,
});

<Table table={table} rows={rows} columns={columns} getRowId={(r) => r.id} manual rowCount={total} pagination="compact" />`}
        />
      }
    />
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-center justify-between gap-3 rounded-md bg-bg-muted px-3 py-2">
      <span className="text-fg-muted">{label}</span>
      <span className="font-medium text-fg tabular-nums">{value}</span>
    </span>
  );
}

/* ─────────────────────────────────────────────────────── wide + narrow story */

interface Usage {
  id: string;
  name: string;
  email: string;
  phone: string;
  seats: number;
  storage: string;
  plan: string;
  renews: string;
}

const USAGE: Usage[] = MEMBERS.slice(0, 10).map((m, i) => ({
  id: m.id,
  name: m.name,
  email: m.email,
  phone: `+66 8${i} 123 45${i}${i}`,
  seats: m.seats,
  storage: `${(i + 1) * 1.4}0 GB`,
  plan: ["Free", "Team", "Business"][i % 3]!,
  renews: `2026-0${(i % 9) + 1}-14`,
}));

function WideStory() {
  const [pinned, setPinned] = React.useState(true);
  const [sticky, setSticky] = React.useState(true);
  const [cards, setCards] = React.useState(false);

  const columns: TableColumns<Usage, "name" | "email" | "phone" | "seats" | "storage" | "plan" | "renews"> = [
    // `name` sits OUTSIDE the band on purpose: a band whose leaves are partly pinned would scroll
    // away from its own columns, and Table dev-warns about exactly that.
    { key: "name", header: "Name", sortable: true, width: 200, pin: pinned ? "start" : undefined, cardPriority: "primary" },
    {
      header: "Contact",
      columns: [
        { key: "email", header: "Email", width: 240 },
        { key: "phone", header: "Phone", width: 180 },
      ],
    },
    {
      header: "Usage",
      columns: [
        { key: "seats", header: "Seats", align: "end", sortable: true, width: 120 },
        { key: "storage", header: "Storage", align: "end", width: 140 },
      ],
    },
    { key: "plan", header: "Plan", width: 140 },
    { key: "renews", header: "Renews", width: 160, pin: pinned ? "end" : undefined },
  ];

  return (
    <StoryPlayground
      title="Banded headers, pinned columns, sticky header, card stack"
      description="Four things neither reference has. Scroll sideways and the pinned edges hold — with a shadow that only appears while the scroller is ACTUALLY clipping. Turn on cards and narrow the window below 768px for a real <ul> instead of a scrolling grid."
      preview={
        <Table
          rows={USAGE}
          columns={columns}
          getRowId={(row) => row.id}
          size="sm"
          title="Account usage"
          stickyHeader={sticky}
          maxHeight={sticky ? 320 : undefined}
          responsive={cards ? "cards" : "scroll"}
          selection="multiple"
        />
      }
      controls={
        <>
          <ControlToggle label="Pinned columns" checked={pinned} onChange={setPinned} />
          <ControlToggle label="Sticky header" checked={sticky} onChange={setSticky} />
          <ControlToggle label="Card stack under 768px" checked={cards} onChange={setCards} />
          <p className="text-sm text-fg-muted">A pinned column needs an explicit width — sticky cannot resolve an auto width into an offset.</p>
        </>
      }
      footer={
        <CodeBlock
          code={`const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia@untitledui.com", phone: "+66 80 123 4500",
    seats: 4, storage: "1.40 GB", plan: "Team", renews: "2026-01-14" },
];

<Table
  rows={rows}
  getRowId={(r) => r.id}
  size="sm"
  title="Account usage"

  {/* banded headers nest exactly one level */}
  columns={[
    {/* pinned columns live OUTSIDE a band — a partly-pinned band scrolls away from its leaves */}
    { key: "name", header: "Name", sortable: true, width: 200, pin: "start" },
    { header: "Contact", columns: [
      { key: "email", header: "Email", width: 240 },
      { key: "phone", header: "Phone", width: 180 },
    ]},
    { header: "Usage", columns: [
      { key: "seats", header: "Seats", align: "end", width: 120 },
      { key: "storage", header: "Storage", align: "end", width: 140 },
    ]},
    { key: "plan", header: "Plan", width: 140 },
    { key: "renews", header: "Renews", width: 160, pin: "end" },
  ]}

  stickyHeader maxHeight={320}
  responsive="cards"
  selection="multiple"
/>`}
        />
      }
    />
  );
}

/* ───────────────────────────────────────────────────────────────── reference */

function ReferenceGrid() {
  const small = MEMBERS.slice(0, 3);
  const columns: TableColumns<Member, "name" | "role" | "seats"> = [
    { key: "name", header: "Name", grow: true, sortable: true },
    { key: "role", header: "Role" },
    { key: "seats", header: "Seats", align: "end" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <ExampleBlock
        title="Sizes"
        description="sm — 36px header / 56px rows · md — 44 / 72 (the default). Header and body pad from ONE value at each size, so the columns line up."
        code={`{/* sm */}
<Table size="sm" rows={rows} getRowId={(r) => r.id} columns={columns} />

{/* md — default */}
<Table rows={rows} getRowId={(r) => r.id} columns={columns} />`}
      >
        <div className="flex w-full flex-col gap-6">
          {SIZES.map((s) => (
            <Table key={s} size={s} rows={small} columns={columns} getRowId={(r) => r.id} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Treatments"
        description="Hairline dividers or alternating fills. ONE union — never a `zebra` boolean, because only one can win."
        code={`{/* divided — default */}
<Table treatment="divided" rows={rows} getRowId={(r) => r.id} columns={columns} />

{/* striped */}
<Table treatment="striped" rows={rows} getRowId={(r) => r.id} columns={columns} />`}
      >
        <div className="flex w-full flex-col gap-6">
          {TREATMENTS.map((t) => (
            <Table key={t} treatment={t} rows={MEMBERS.slice(0, 5)} columns={columns} getRowId={(r) => r.id} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Selection modes"
        description="multiple gives a checkbox column plus select-all; single gives radios and NO select-all — there is nothing to select all of. A selected row is tinted, deliberately not the same colour as hover."
        code={`{/* multiple — checkbox column + select-all header */}
<Table selection="multiple" rows={rows} getRowId={(r) => r.id} columns={columns} />

{/* single — radios, no select-all */}
<Table selection="single" rows={rows} getRowId={(r) => r.id} columns={columns} />`}
      >
        <div className="flex w-full flex-col gap-6">
          {(["multiple", "single"] as const).map((s) => (
            <Table key={s} selection={s} rows={small} columns={columns} getRowId={(r) => r.id} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Loading holds the table's shape. Empty and filtered-to-empty are different messages — only one of them can offer Clear filters."
        code={`{/* loading — skeleton rows at the real row height */}
<Table loading rows={[]} getRowId={(r) => r.id} columns={columns} />

{/* empty — no data at all */}
<Table rows={[]} getRowId={(r) => r.id} columns={columns} />

{/* error — with a retry */}
<Table rows={[]} getRowId={(r) => r.id} columns={columns}
  error="Couldn't load members" onRetry={() => {}} />`}
      >
        <div className="flex w-full flex-col gap-6">
          <Table loading loadingRows={3} rows={[]} columns={columns} getRowId={(r) => r.id} />
          <Table rows={[]} columns={columns} getRowId={(r) => r.id} />
          <Table rows={[]} columns={columns} getRowId={(r) => r.id} error="Couldn't load members" onRetry={() => {}} />
        </div>
      </ExampleBlock>
    </div>
  );
}
