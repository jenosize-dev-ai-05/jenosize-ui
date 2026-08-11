import * as React from "react";

import { Button, cn, Input, Table, useTable, type RowActions, type TableColumns, type TableFilters } from "../../src";
import { CheckIcon, DownloadIcon, LoaderIcon, PencilIcon, PlusIcon, TrashIcon, XIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";

import {
  APPROVAL_COLUMNS,
  APPROVAL_SEED,
  C,
  countFetched,
  countLoading,
  findTeam,
  MEMBERS,
  MEMBERS_8,
  MemberIdentity,
  Note,
  patchTeam,
  Readout,
  StatusBadge,
  TableStory,
  TEAM_ROOTS,
  TEAM_SERVER,
  teamExpansion,
  type Approval,
  type Member,
  type TeamNode,
} from "./table-shared";

/**
 * Five real screens. Everything here is a composition the capability tour has already explained —
 * the point is what they look like together, not another pass over the props.
 *
 * The three integration gotchas (editable cells, the cell-local counter-example, the lazy tree)
 * live here too, deliberately compressed: a live demo you can break, three lines of why, and a
 * snippet short enough to read. The full reasoning is in `docs/components/table.md`.
 */

/* ══════════════════════════════════════════════════════════ 1 · team roster */

const ROSTER_COLUMNS: TableColumns<Member, "name" | "status" | "role" | "seats" | "lastActive"> = [
  {
    key: "name",
    header: "Name",
    sortable: true,
    width: "grow",
    cardPriority: "primary",
    cell: (row) => <MemberIdentity row={row} />,
    value: (row) => row.name,
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    filter: { kind: "facet", label: "Status" },
    cell: (row) => <StatusBadge status={row.status} />,
    value: (row) => row.status,
  },
  { key: "role", header: "Role", sortable: true, filter: { kind: "facet", label: "Role" }, tooltip: "What this member can do in the workspace." },
  { key: "seats", header: "Seats", sortable: true, align: "end", filter: { kind: "number", label: "Seats" } },
  { key: "lastActive", header: "Last active", sortable: true, filter: { kind: "dateRange", label: "Last active" } },
];

/** Compositions, not variants — presentation moved to the slot, so what a row is MADE OF is the axis
 *  worth a control. `mixed` is the one the other two cannot express. */
const ROSTER_COMPOSITIONS = ["icons", "mixed", "menu"] as const;

/** One source for the row's slots: the scene renders this and `buildRosterCode` prints it, so the
 *  shown source cannot drift from the preview. `edit`/`remove`/`invite` are the reader's own. */
const ROSTER_SLOTS: Record<(typeof ROSTER_COMPOSITIONS)[number], string> = {
  icons: `    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
      confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                 confirmLabel: "Delete" } },`,
  mixed: `    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "link", label: "View profile", href: \`/members/\${r.id}\` },
    { display: "menu", items: [
      { label: "Resend invite", onClick: () => invite(r) },
      { separator: true },
      { label: "Delete", color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                   confirmLabel: "Delete" } },
    ] },`,
  menu: `    { display: "menu", items: [
      { label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
      { separator: true },
      { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                   confirmLabel: "Delete" } },
    ] },`,
};

/** The live half of `ROSTER_SLOTS`, kept directly beneath it so the pair is one screenful. */
const ROSTER_ACTIONS: Record<(typeof ROSTER_COMPOSITIONS)[number], RowActions<Member>> = {
  icons: (r) => [
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
    {
      display: "icon",
      label: "Delete",
      icon: <TrashIcon />,
      color: "error",
      onClick: () => {},
      confirm: { title: `Delete ${r.name}?`, description: "This cannot be undone.", confirmLabel: "Delete" },
    },
  ],
  mixed: (r) => [
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
    { display: "link", label: "View profile", href: `/members/${r.id}` },
    {
      display: "menu",
      items: [
        { label: "Resend invite", onClick: () => {} },
        { separator: true },
        {
          label: "Delete",
          color: "error",
          onClick: () => {},
          confirm: { title: `Delete ${r.name}?`, description: "This cannot be undone.", confirmLabel: "Delete" },
        },
      ],
    },
  ],
  menu: (r) => [
    {
      display: "menu",
      items: [
        { label: "Edit", icon: <PencilIcon />, onClick: () => {} },
        { separator: true },
        {
          label: "Delete",
          icon: <TrashIcon />,
          color: "error",
          onClick: () => {},
          confirm: { title: `Delete ${r.name}?`, description: "This cannot be undone.", confirmLabel: "Delete" },
        },
      ],
    },
  ],
};

function buildRosterCode(state: { composition: (typeof ROSTER_COMPOSITIONS)[number] }) {
  return `const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia0@example.com", status: "active",
    role: "Admin", seats: 1, lastActive: "2026-07-31" },
  { id: "2", name: "Phoenix Baker", email: "phoenix1@example.com", status: "invited",
    role: "Admin", seats: 2, lastActive: "2026-07-28" },
];

const columns = [
  { key: "name", header: "Name", sortable: true, width: "grow", cardPriority: "primary",
    value: (r) => r.name,
    cell: (r) => (
      <span className="flex items-center gap-3">
        <Avatar size="sm" name={r.name} />
        <span className="min-w-0">
          <span className="block truncate font-medium text-primary">{r.name}</span>
          <span className="block truncate text-tertiary">{r.email}</span>
        </span>
      </span>
    ) },

  { key: "status", header: "Status", sortable: true, value: (r) => r.status,
    filter: { kind: "facet", label: "Status" },
    cell: (r) => {
      const tone = { active: "success", invited: "warning", archived: "neutral" }[r.status];
      return <Badge size="sm" shape="pill" color={tone} leading={<Indicator size="sm" color={tone} />}>{r.status}</Badge>;
    } },

  { key: "role", header: "Role", sortable: true, filter: { kind: "facet", label: "Role" },
    tooltip: "What this member can do in the workspace." },
  { key: "seats", header: "Seats", sortable: true, align: "end", filter: { kind: "number", label: "Seats" } },
  { key: "lastActive", header: "Last active", sortable: true, filter: { kind: "dateRange", label: "Last active" } },
];

{/* the engine: data + every piece of state */}
const table = useTable({ rows, columns, getRowId: (r) => r.id, selection: "multiple", paginate: { defaultPageSize: 8 } });

{/* the view: chrome only */}
<Table
  table={table}
  title="Team members"
  badge={rows.length}
  description="Manage who has access to this workspace."
  headerActions={
    <div className="flex gap-2">
      <Button size="sm" variant="secondary" leading={<DownloadIcon />}>Export</Button>
      <Button size="sm" leading={<PlusIcon />}>Invite</Button>
    </div>
  }
  toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}
  bulkActions={[
    { label: "Archive", onClick: (ids) => archive([...ids]) },
    { label: "Delete", color: "error", onClick: (ids) => remove([...ids]),
      confirm: { title: "Delete selected members?", confirmLabel: "Delete" } },
  ]}
  rowActions={(r) => [
${ROSTER_SLOTS[state.composition]}
  ]}
  pagination
  pageSizeOptions={[8, 16, 24, 48]}
/>`;
}

function TeamRosterScene() {
  const [composition, setComposition] = React.useState<(typeof ROSTER_COMPOSITIONS)[number]>("mixed");

  const table = useTable({ rows: MEMBERS, columns: ROSTER_COLUMNS, getRowId: (row) => row.id, selection: "multiple", paginate: { defaultPageSize: 8 } });

  return (
    <ExampleBlock
      hero
      title="Team members — the whole thing at once"
      description="Card header with actions, search, three filter kinds with removable chips, a Columns menu, multi-selection that swaps the toolbar for a bulk bar, per-row actions with a shared confirm dialog, and a pager. Every one of those is a bounded prop — there are no compound parts to assemble."
      code={buildRosterCode({ composition })}
      // ExampleBlock stacks its controls full-width; one select does not need the whole page.
      controls={
        <div className="max-w-56">
          <ControlSelect label="Row composition" value={composition} options={ROSTER_COMPOSITIONS} onChange={setComposition} />
        </div>
      }
    >
      <div className="w-full">
        <Table
          table={table}
          title="Team members"
          badge={MEMBERS.length}
          description="Manage who has access to this workspace."
          caption="Team members"
          headerActions={
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" leading={<DownloadIcon />}>
                Export
              </Button>
              <Button size="sm" leading={<PlusIcon />}>
                Invite
              </Button>
            </div>
          }
          toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}
          bulkActions={[
            { label: "Archive", onClick: () => {} },
            {
              label: "Delete",
              color: "error",
              onClick: () => {},
              confirm: { title: "Delete selected members?", description: "This cannot be undone.", confirmLabel: "Delete" },
            },
          ]}
          rowActions={ROSTER_ACTIONS[composition]}
          pagination
          pageSizeOptions={[8, 16, 24, 48]}
        />
      </div>
    </ExampleBlock>
  );
}

/* ═══════════════════════════════════════════════════════ 2 · approvals inbox */

function ApprovalsScene() {
  const [rows, setRows] = React.useState<Approval[]>(APPROVAL_SEED);

  const decide = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id));

  const table = useTable({ rows, columns: APPROVAL_COLUMNS, getRowId: (r) => r.id });

  return (
    <ExampleBlock
      title="Approvals inbox — decide, and the row leaves"
      description="A list that empties itself. Two icon actions, a confirm on the destructive one, and the empty Callout waiting underneath — clear all three to see it. It is also the clearest case for tone on an icon slot: Approve reads green and Reject red, because tone tints the GLYPH while the ghost box stays the box. Both used to render an identical gray, since the icon presentation was the one that dropped tone on the floor."
      code={`const [rows, setRows] = useState([
  { id: "a1", who: "Olivia Rhye", kind: "Annual leave", detail: "12–16 Aug · 5 days" },
  { id: "a2", who: "Phoenix Baker", kind: "Overtime", detail: "2 Aug · 3 hours" },
]);

const decide = (id) => setRows((prev) => prev.filter((r) => r.id !== id));

const table = useTable({
  rows,
  getRowId: (r) => r.id,
  columns: [
    { key: "who", header: "Requester", width: "grow" },
    { key: "kind", header: "Type" },
    { key: "detail", header: "Detail" },
  ],
});

<Table
  table={table}
  size="sm"
  title="Waiting on you"
  badge={rows.length}
  rowActions={(r) => [
    { display: "icon", label: "Approve", icon: <CheckIcon />, color: "success", onClick: () => decide(r.id) },
    { display: "icon", label: "Reject", icon: <XIcon />, color: "error", onClick: () => decide(r.id),
      confirm: { title: "Reject request?", description: "The requester will be notified.",
                 confirmLabel: "Reject" } },
  ]}
/>`}
    >
      <div className="flex w-full flex-col gap-3">
        <Table
          table={table}
          size="sm"
          title="Waiting on you"
          badge={rows.length}
          rowActions={(r) => [
            { display: "icon", label: "Approve", icon: <CheckIcon />, color: "success", onClick: () => decide(r.id) },
            {
              display: "icon",
              label: "Reject",
              icon: <XIcon />,
              color: "error",
              onClick: () => decide(r.id),
              confirm: { title: "Reject request?", description: "The requester will be notified.", confirmLabel: "Reject" },
            },
          ]}
        />
        {rows.length < APPROVAL_SEED.length ? (
          <Button size="sm" variant="secondary" className="self-start" onClick={() => setRows(APPROVAL_SEED)}>
            Reset the inbox
          </Button>
        ) : null}
      </div>
    </ExampleBlock>
  );
}

/* ══════════════════════════════════════════════════════════ 3 · server-side */

/**
 * The `status` facet declares its `options` EXPLICITLY, and that is not decoration.
 *
 * Omit them and the control derives its list — and its counts — from the rows the engine holds
 * (`getFacetedUniqueValues`). Client-side that is every row. Under `manual` it is only the page the
 * server just sent, so a Status dropdown on page 1 of 48 would offer whichever three statuses those
 * five rows happened to have. A server-side facet's vocabulary belongs to the server.
 */
const SERVER_COLUMNS: TableColumns<Member, "name" | "status" | "role" | "seats"> = [
  { key: "name", header: "Name", sortable: true, width: "grow", cell: (row) => <MemberIdentity row={row} />, value: (row) => row.name },
  {
    key: "status",
    header: "Status",
    filter: {
      kind: "facet",
      label: "Status",
      options: [{ value: "active" }, { value: "invited" }, { value: "archived" }],
    },
    cell: (row) => <StatusBadge status={row.status} />,
    value: (row) => row.status,
  },
  { key: "role", header: "Role" },
  { key: "seats", header: "Seats", sortable: true, align: "end" },
];

const PAGE_SIZE = 5;

type ServerKey = "name" | "status" | "role" | "seats";

type ServerSort = { key: ServerKey; dir: "asc" | "desc" } | null;

/** The endpoint, stood in for. Pure and module-level so the effect below reads as a REQUEST rather
 *  than as a data pipeline: it filters, sorts, slices — and reports the filtered TOTAL, the number
 *  the pager needs and the one a naive implementation forgets to recompute. */
function fetchMembers({ query, page, sort, statuses }: { query: string; page: number; sort: ServerSort; statuses: readonly string[] }) {
  const needle = query.trim().toLowerCase();
  const matched = MEMBERS.filter(
    (m) => (statuses.length === 0 || statuses.includes(m.status)) && (needle === "" || `${m.name} ${m.email} ${m.role}`.toLowerCase().includes(needle))
  );
  const ordered = sort
    ? // The spread already copies, so this mutates nothing; `toSorted` would need ES2023 and the
      // project targets ES2021.
      // eslint-disable-next-line unicorn/no-array-sort
      [...matched].sort((a, b) => {
        const av = a[sort.key];
        const bv = b[sort.key];
        const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
        return sort.dir === "asc" ? cmp : -cmp;
      })
    : matched;
  return { rows: ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: matched.length };
}

const LATENCY = 450;
const DEBOUNCE = 300;

function ServerSideScene() {
  const [page, setPage] = React.useState(1);
  const [sort, setSort] = React.useState<ServerSort>(null);
  const [query, setQuery] = React.useState("");
  const [filters, setFilters] = React.useState<TableFilters<ServerKey>>({});

  const [received, setReceived] = React.useState(() => fetchMembers({ query: "", page: 1, sort: null, statuses: [] }));
  const [pending, setPending] = React.useState(false);
  // Keystrokes vs. requests — `searchDebounce` as two numbers you can watch diverge. Typing
  // "olivia" moves the left one six times and the right one once.
  const [keystrokes, setKeystrokes] = React.useState(0);
  const [requests, setRequests] = React.useState(0);

  const statusFilter = filters.status;
  const statuses = statusFilter?.kind === "facet" ? statusFilter.values : [];
  // Joined, so the effect below re-runs on the CONTENTS: `setFilter` hands back a new object every
  // time, and a raw array in the dep list would refetch on any filter change, status or not.
  const statusKey = statuses.join(",");

  const table = useTable({
    rows: received.rows,
    columns: SERVER_COLUMNS,
    getRowId: (row) => row.id,
    manual: true,
    paginate: { rowCount: received.total, page, onPageChange: setPage, pageSize: PAGE_SIZE },
    sort,
    onSortChange: (next) => setSort(next as ServerSort),
    query,
    onQueryChange: (next) => {
      setQuery(next);
      setKeystrokes((n) => n + 1);
    },
    // The input stays on the keystroke; `appliedQuery` lands 300ms after typing stops.
    searchDebounce: DEBOUNCE,
    filters,
    onFiltersChange: setFilters,
  });

  // THE request — keyed on `appliedQuery`, never on `query`. That one substitution is what makes six
  // keystrokes one round-trip, and the cleanup cancels an in-flight one so only the last settled key
  // ever commits (a demo that lets a stale response land looks correct while proving nothing).
  const sentQuery = table.appliedQuery;
  // Counted off the request KEY, not off the effect firing. React's dev-mode double-invoke replays
  // this effect with identical deps, which would open the demo claiming two requests for zero
  // keystrokes — and the count is only worth showing if the reader can trust it.
  const lastRequest = React.useRef<string | null>(null);
  React.useEffect(() => {
    const key = `${sentQuery}|${page}|${sort ? `${sort.key}:${sort.dir}` : ""}|${statusKey}`;
    if (lastRequest.current !== key) {
      lastRequest.current = key;
      setRequests((n) => n + 1);
    }
    setPending(true);
    const timer = setTimeout(() => {
      setReceived(fetchMembers({ query: sentQuery, page, sort, statuses: statusKey ? statusKey.split(",") : [] }));
      setPending(false);
    }, LATENCY);
    return () => clearTimeout(timer);
  }, [sentQuery, page, sort, statusKey]);

  return (
    <TableStory
      title="Server-side — the same component, controlled"
      description={
        <>
          <C>manual: true</C> means the engine applies nothing: it emits what the user asked for and renders exactly the rows that come back. All four intents
          have the same shape — <C>onPageChange</C>, <C>onSortChange</C>, <C>onQueryChange</C>, <C>onFiltersChange</C> — so the toolbar and the pager become a
          request, and <C>rowCount</C> is the filtered total. The invariants still hold on this side of the wire: filtering emits page 1 with the selection
          cleared, and if the total shrinks below your page, <C>onPageChange</C> fires rather than leaving you on a blank grid. The one thing this side does not
          get is the &ldquo;Select all N&rdquo; escalation — the engine holds the page the server sent, so it cannot name the ids it never fetched, and a
          fully-ticked page reports <C>selectionState: &quot;page&quot;</C>.
          <br />
          <br />
          <strong>The search box is the one intent you must not emit per keystroke.</strong> <C>searchDebounce: {DEBOUNCE}</C> splits the query in two:{" "}
          <C>query</C> stays on the keystroke (it is what the input renders, so lagging it would drop letters) while <C>table.appliedQuery</C> lands once typing
          stops — and <em>that</em> is the fetch key. Type <strong>olivia</strong> slowly and watch the two counters below diverge: six keystrokes, one request.
          Then delete it in one go — clearing is exempt from the delay, because a Clear that leaves the narrowed rows up for another {DEBOUNCE}ms reads as a
          broken button.
        </>
      }
      preview={
        <Table
          table={table}
          size="sm"
          title="Members"
          badge={received.total}
          toolbar={{ search: { placeholder: "Search members" } }}
          loading={pending}
          loadingRows={PAGE_SIZE}
          pagination="compact"
          pageSizeOptions={[PAGE_SIZE, 10, 25]}
        />
      }
      controls={
        <>
          <Readout label="Keystrokes" value={String(keystrokes)} />
          <Readout label="Requests sent" value={String(requests)} />
          <Readout label="Typed (query)" value={table.query || "(empty)"} />
          <Readout label="Sent (appliedQuery)" value={sentQuery || "(empty)"} />
          <Readout label="Requested page" value={`${page} of ${Math.max(1, Math.ceil(received.total / PAGE_SIZE))}`} />
          <Readout label="Rows received" value={`${received.rows.length} of ${received.total} matched`} />
          <Readout label="Sort sent" value={sort ? `${sort.key} ${sort.dir}` : "none"} />
          <Readout label="Request" value={pending ? "in flight" : "idle"} />
          <Note className="col-span-full">
            The page reset rides the <em>applied</em> edge too. Search from page 5: you stay on page 5 until the query lands, then get page 1 — because bouncing
            early would spend a second request on the query you just replaced. Filtering is immediate by contrast (nothing to settle), and nothing here calls{" "}
            <C>setPage(1)</C>: that reset is the hook&apos;s, the same one the client-side tables get.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const [page, setPage] = useState(1);
const [sort, setSort] = useState(null);
const [query, setQuery] = useState("");
const [filters, setFilters] = useState({});

const [received, setReceived] = useState({ rows: [], total: 0 });
const [isLoading, setLoading] = useState(false);

const table = useTable({
  rows: received.rows,
  columns,               {/* the status column declares filter.options EXPLICITLY — a derived
                              facet would only see the page the server just sent */}
  getRowId: (r) => r.id,
  manual: true,          {/* we sort, filter and paginate NOTHING — you do */}
  paginate: {
    rowCount: received.total,   {/* the FILTERED total; without it the page count is unknowable */}
    page, onPageChange: setPage,
    pageSize: 5,
  },
  sort, onSortChange: setSort,
  query, onQueryChange: setQuery,
  searchDebounce: 300,   {/* query stays on the keystroke; appliedQuery lands 300ms after typing
                              stops — and the page reset rides that same edge */}
  filters, onFiltersChange: setFilters,   {/* the whole next object, not the key that moved */}
});

{/* THE request. Keyed on appliedQuery, never on query — that one substitution is what makes six
    keystrokes one round-trip. The cleanup cancels an in-flight one, so a stale response can't land. */}
useEffect(() => {
  const controller = new AbortController();
  setLoading(true);
  fetchMembers({ page, sort, query: table.appliedQuery, filters, pageSize: 5 }, controller.signal)
    .then((next) => { setReceived(next); setLoading(false); });
  return () => controller.abort();
}, [table.appliedQuery, page, sort, filters]);

{/* filtering emits page 1 + an empty selection on its own — never pair setFilter with setPage(1) */}
<Table table={table} size="sm" title="Members" badge={received.total}
       toolbar={{ search: { placeholder: "Search members" } }}
       loading={isLoading} loadingRows={5}
       pagination="compact" pageSizeOptions={[5, 10, 25]} />`}
        />
      }
    />
  );
}

/* ═════════════════════════════════════════════════════════ 4 · editable cells */

type EditField = "name" | "seats";

const cellKey = (rowId: string, field: EditField) => `${rowId}:${field}`;

/** The one rule a draft must pass. Pure, so the cell renders the reason and `commit` refuses using
 *  the SAME function — no second copy to drift. */
function validateCell(field: EditField, value: string): string | null {
  if (field === "name") return value.trim().length === 0 ? "Name is required" : null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 99) return "Whole number, 1–99";
  return null;
}

interface CellDraft {
  value: string;
  state: "editing" | "saving" | "error";
}

interface CellEditor {
  drafts: ReadonlyMap<string, CellDraft>;
  start: (rowId: string, field: EditField, current: string) => void;
  change: (rowId: string, field: EditField, value: string) => void;
  cancel: (rowId: string, field: EditField) => void;
  commit: (rowId: string, field: EditField, value: string) => void;
  discardAll: () => void;
}

const CellEditorContext = React.createContext<CellEditor | null>(null);

function useCellEditor(): CellEditor {
  const editor = React.useContext(CellEditorContext);
  if (!editor) throw new Error("An editable cell must render inside <CellEditorProvider>.");
  return editor;
}

/**
 * Owns every open draft — and nothing else.
 *
 * `children` is an element the PAGE created, so a keystroke (provider state) leaves that element
 * identical and React skips the `<Table>` subtree. Measured with a counter inside `columns[].cell`:
 * typing adds ZERO calls where sorting adds one per row.
 */
function CellEditorProvider({ save, children }: { save: (rowId: string, field: EditField, value: string) => Promise<void>; children: React.ReactNode }) {
  const [drafts, setDrafts] = React.useState<ReadonlyMap<string, CellDraft>>(() => new Map());

  const put = React.useCallback((key: string, draft: CellDraft) => setDrafts((prev) => new Map(prev).set(key, draft)), []);
  const drop = React.useCallback(
    (key: string) =>
      setDrafts((prev) => {
        const next = new Map(prev);
        next.delete(key);
        return next;
      }),
    []
  );

  const runSave = React.useCallback(
    async (key: string, rowId: string, field: EditField, value: string) => {
      put(key, { value, state: "saving" });
      try {
        await save(rowId, field, value);
        drop(key); // the value is in the rows now — the draft has no reason to exist
      } catch {
        put(key, { value, state: "error" });
      }
    },
    [drop, put, save]
  );

  const editor = React.useMemo<CellEditor>(
    () => ({
      drafts,
      start: (rowId, field, current) => put(cellKey(rowId, field), { value: current, state: "editing" }),
      change: (rowId, field, value) => put(cellKey(rowId, field), { value, state: "editing" }),
      cancel: (rowId, field) => drop(cellKey(rowId, field)),
      commit: (rowId, field, value) => {
        // The validator refuses; the cell is already showing why, so there is nothing to report.
        if (validateCell(field, value)) return;
        void runSave(cellKey(rowId, field), rowId, field, value);
      },
      discardAll: () => setDrafts(new Map()),
    }),
    [drafts, drop, put, runSave]
  );

  return <CellEditorContext.Provider value={editor}>{children}</CellEditorContext.Provider>;
}

/** Resting: the committed value, as a control that opens the editor. Editing: an `<Input>`. */
function EditableCell({ rowId, field, value, label, align }: { rowId: string; field: EditField; value: string; label: string; align?: "end" }) {
  const editor = useCellEditor();
  const draft = editor.drafts.get(cellKey(rowId, field));
  const invalidReason = draft ? validateCell(field, draft.value) : null;

  if (!draft || draft.state === "error") {
    return (
      <span className={cn("flex items-center gap-2", align === "end" && "justify-end")}>
        <button
          type="button"
          onClick={() => editor.start(rowId, field, draft?.value ?? value)}
          className="-mx-1.5 rounded-lg px-1.5 py-0.5 text-left outline-focus-ring hover:bg-secondary focus-visible:outline-2"
        >
          {draft?.state === "error" ? draft.value : value}
        </button>
        {draft?.state === "error" ? (
          <span className="flex shrink-0 items-center gap-1 text-xs text-error-primary">
            Couldn&rsquo;t save
            <Button variant="link" size="sm" onClick={() => editor.commit(rowId, field, draft.value)}>
              Retry
            </Button>
          </span>
        ) : null}
      </span>
    );
  }

  // Enter / blur commit, Escape reverts. An untouched value is a cancel, not a save.
  const settle = () => (draft.value === value ? editor.cancel(rowId, field) : editor.commit(rowId, field, draft.value));

  return (
    <Input
      autoFocus
      size="sm"
      aria-label={label}
      value={draft.value}
      error={invalidReason ?? undefined}
      disabled={draft.state === "saving"}
      inputMode={field === "seats" ? "numeric" : undefined}
      className={field === "seats" ? "w-24" : "w-full"}
      trailing={draft.state === "saving" ? <LoaderIcon aria-hidden="true" className="size-4 animate-spin" /> : undefined}
      onChange={(event) => editor.change(rowId, field, event.target.value)}
      onBlur={settle}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          settle();
        } else if (event.key === "Escape") {
          event.preventDefault();
          editor.cancel(rowId, field);
        }
      }}
    />
  );
}

/**
 * Module-level, so it is provably stable: nothing about an open draft reaches `columns`. That is
 * what the provider buys. `value` is declared because `cell` renders a node — a column of editors
 * has no sort order of its own.
 *
 * `overflow: "visible"` because the default clipped the editor's own validation message to
 * "Whole number, 1" and there is nothing to hover for the rest of it.
 */
const EDITABLE_COLUMNS: TableColumns<Member, "name" | "seats" | "status"> = [
  {
    key: "name",
    header: "Name",
    width: "grow",
    sortable: true,
    overflow: "visible",
    cell: (row) => <EditableCell rowId={row.id} field="name" value={row.name} label={`Name for ${row.email}`} />,
    value: (row) => row.name,
  },
  {
    key: "seats",
    header: "Seats",
    align: "end",
    sortable: true,
    width: 170,
    overflow: "visible",
    cell: (row) => <EditableCell rowId={row.id} field="seats" value={String(row.seats)} label={`Seats for ${row.name}`} align="end" />,
    value: (row) => row.seats,
  },
  {
    key: "status",
    header: "Status",
    filter: { kind: "facet", label: "Status" },
    cell: (row) => <StatusBadge status={row.status} />,
    value: (row) => row.status,
  },
];

/** A consumer, so the counts re-render without the table re-rendering with them. */
function DraftReadouts() {
  const { drafts, discardAll } = useCellEditor();
  let open = 0;
  let saving = 0;
  let failed = 0;
  for (const draft of drafts.values()) {
    if (draft.state === "editing") open += 1;
    else if (draft.state === "saving") saving += 1;
    else failed += 1;
  }

  return (
    <>
      <Readout label="Open drafts" value={String(open)} />
      <Readout label="Saving" value={String(saving)} />
      <Readout label="Failed" value={String(failed)} />
      <Button
        size="sm"
        variant="secondary"
        className="self-end"
        disabled={drafts.size === 0}
        // Blur is a COMMIT, so a plain button here saved the open draft on its way to being
        // clicked — the one control whose whole job is not to save.
        onMouseDown={(event) => event.preventDefault()}
        onClick={discardAll}
      >
        Discard drafts
      </Button>
    </>
  );
}

/** The recipe: the draft lives in a provider, the truth lives in `rows`. */
function ProviderEditor({ fail }: { fail: boolean }) {
  const [rows, setRows] = React.useState<Member[]>(MEMBERS_8);

  // A ref, so `save` stays stable while the toggle still takes effect on the NEXT save.
  const failRef = React.useRef(fail);
  React.useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const save = React.useCallback(
    (rowId: string, field: EditField, value: string) =>
      new Promise<void>((resolve, reject) => {
        setTimeout(() => {
          if (failRef.current) {
            reject(new Error("save failed"));
            return;
          }
          setRows((prev) => prev.map((row) => (row.id === rowId ? { ...row, [field]: field === "seats" ? Number(value) : value } : row)));
          resolve();
        }, 700);
      }),
    []
  );

  const table = useTable({ rows, columns: EDITABLE_COLUMNS, getRowId: (row) => row.id, paginate: { defaultPageSize: 4 } });

  return (
    <CellEditorProvider save={save}>
      <div className="flex flex-col gap-3">
        <Table table={table} size="sm" pagination pageSizeOptions={[4, 8]} toolbar={{ search: { placeholder: "Search people" } }} />
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <DraftReadouts />
        </div>
      </div>
    </CellEditorProvider>
  );
}

/** The counter-example: draft AND committed value both inside the cell. */
function LocalDraftCell({ initial, label }: { initial: string; label: string }) {
  const [value, setValue] = React.useState(initial);
  const [draft, setDraft] = React.useState<string | null>(null);

  if (draft === null) {
    return (
      <button
        type="button"
        onClick={() => setDraft(value)}
        className="-mx-1.5 rounded-lg px-1.5 py-0.5 text-left outline-focus-ring hover:bg-secondary focus-visible:outline-2"
      >
        {value}
      </button>
    );
  }

  const settle = () => {
    setValue(draft);
    setDraft(null);
  };

  return (
    <Input
      autoFocus
      size="sm"
      aria-label={label}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={settle}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          settle();
        } else if (event.key === "Escape") {
          event.preventDefault();
          setDraft(null);
        }
      }}
    />
  );
}

const LOCAL_DRAFT_COLUMNS: TableColumns<Member, "name" | "seats" | "status"> = [
  {
    key: "name",
    header: "Name",
    width: "grow",
    sortable: true,
    overflow: "visible",
    cell: (row) => <LocalDraftCell initial={row.name} label={`Name for ${row.email}`} />,
    value: (row) => row.name,
  },
  { key: "seats", header: "Seats", align: "end", sortable: true, width: 170 },
  { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} />, value: (row) => row.status },
];

function LocalEditor() {
  const table = useTable({ rows: MEMBERS_8, columns: LOCAL_DRAFT_COLUMNS, getRowId: (row) => row.id, paginate: { defaultPageSize: 4 } });

  return <Table table={table} size="sm" pagination pageSizeOptions={[4, 8]} toolbar={{ search: { placeholder: "Search people" } }} />;
}

const PROVIDER_CODE = `{/* ONE pure rule — the cell shows why, commit refuses. No second copy. */}
const validate = (field, value) =>
  field === "name"
    ? (value.trim() ? null : "Name is required")
    : (Number.isSafeInteger(+value) && +value >= 1 && +value <= 99 ? null : "Whole number, 1–99");

{/* The DRAFT lives here — never in the cell, and never in the rows. */}
const CellEditorContext = createContext(null);

function CellEditorProvider({ save, children }) {
  const [drafts, setDrafts] = useState(() => new Map());
  const put = (k, d) => setDrafts((p) => new Map(p).set(k, d));
  const drop = (k) => setDrafts((p) => { const n = new Map(p); n.delete(k); return n; });

  const editor = useMemo(() => ({
    drafts,
    start:  (id, f, current) => put(\`\${id}:\${f}\`, { value: current, state: "editing" }),
    change: (id, f, value)   => put(\`\${id}:\${f}\`, { value, state: "editing" }),
    cancel: (id, f)          => drop(\`\${id}:\${f}\`),
    commit: async (id, f, value) => {
      if (validate(f, value)) return;
      const k = \`\${id}:\${f}\`;
      put(k, { value, state: "saving" });
      try { await save(id, f, value); drop(k); }   // committed → the draft has no reason to exist
      catch { put(k, { value, state: "error" }); }
    },
  }), [drafts, save]);

  return <CellEditorContext.Provider value={editor}>{children}</CellEditorContext.Provider>;
}

{/* Module-level and stable: nothing about an open draft reaches \`columns\`, so a keystroke
    re-renders the provider and the cells — never the table. \`overflow: "visible"\` because
    \`truncate\` clips the editor's own validation message. */}
const columns = [
  { key: "name", header: "Name", width: "grow", sortable: true, overflow: "visible",
    value: (r) => r.name,
    cell: (r) => <EditableCell rowId={r.id} field="name" value={r.name} label={\`Name for \${r.email}\`} /> },
  { key: "seats", header: "Seats", align: "end", sortable: true, width: 170, overflow: "visible",
    value: (r) => r.seats,
    cell: (r) => <EditableCell rowId={r.id} field="seats" value={String(r.seats)} label={\`Seats for \${r.name}\`} /> },
];

const [rows, setRows] = useState(seed);
const save = useCallback((id, field, value) => api.patch(id, { [field]: value })
  .then(() => setRows((p) => p.map((r) => (r.id === id ? { ...r, [field]: value } : r)))), []);

const table = useTable({ rows, columns, getRowId: (r) => r.id, paginate: { defaultPageSize: 4 } });

<CellEditorProvider save={save}>
  <Table table={table} size="sm" pagination toolbar={{ search: true }} />
</CellEditorProvider>`;

const LOCAL_CODE = `{/* ✗ The shape to RECOGNISE, not to copy: the cell owns the truth, so unmounting loses it. */}
function LocalDraftCell({ initial, label }) {
  const [value, setValue] = useState(initial);   // ← survives only while this cell is mounted
  const [draft, setDraft] = useState(null);

  if (draft === null) return <button type="button" onClick={() => setDraft(value)}>{value}</button>;

  const settle = () => { setValue(draft); setDraft(null); };

  return (
    <Input
      autoFocus size="sm" aria-label={label} value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={settle}
      onKeyDown={(e) => {
        if (e.key === "Enter") { e.preventDefault(); settle(); }
        else if (e.key === "Escape") { e.preventDefault(); setDraft(null); }
      }}
    />
  );
}

{/* \`initial\` is a seed, and a seed is not state: after the first mount the prop is ignored. */}
const columns = [
  { key: "name", header: "Name", width: "grow", sortable: true, overflow: "visible",
    value: (r) => r.name,
    cell: (r) => <LocalDraftCell initial={r.name} label={\`Name for \${r.email}\`} /> },
  { key: "seats", header: "Seats", align: "end", sortable: true, width: 170 },
];

const table = useTable({ rows, columns, getRowId: (r) => r.id, paginate: { defaultPageSize: 4 } });

<Table table={table} size="sm" pagination toolbar={{ search: true }} />`;

function EditableCellsScene() {
  const [local, setLocal] = React.useState(false);
  const [fail, setFail] = React.useState(false);

  return (
    <TableStory
      title="Editable cells — the draft is not the data"
      description={
        <>
          Click a name or a seat count. <strong>Enter</strong> or blur commits, <strong>Esc</strong> reverts, an untouched value is a cancel. Three rules and
          the whole thing behaves: the <strong>rows</strong> own the committed value, a <strong>provider</strong> owns the open draft (keyed by row id, so it
          follows its row through a sort), and <C>columns</C> never sees either — so typing re-renders the cells and not the table.
        </>
      }
      preview={local ? <LocalEditor /> : <ProviderEditor fail={fail} />}
      controls={
        <>
          <ControlSelect
            label="The draft lives in"
            value={local ? "cell" : "provider"}
            options={[
              { value: "provider", label: "a provider ✓" },
              { value: "cell", label: "the cell ✗" },
            ]}
            onChange={(v) => setLocal(v === "cell")}
          />
          {local ? null : <ControlToggle label="Next save fails" checked={fail} onChange={setFail} />}
          <Note className="col-span-full">
            {local ? (
              <>
                Edit a name, press Enter — it sticks. Now <strong>page to 2 and back</strong>: the row reads what it always read. Nothing failed and nothing
                warned; the cell simply unmounted, and it was holding the only copy. Sorting keeps it, because rows are keyed by id and a re-order carries the
                component with the row — pagination, filtering and hiding a column do not.
              </>
            ) : (
              <>
                Same test: edit, page away, come back. The value is still there, because it went into <C>rows</C>. Turn on <strong>Next save fails</strong> and
                the failed draft survives sort, search and paging too — it is keyed by row id, not by screen position.
              </>
            )}
          </Note>
        </>
      }
      footer={<CodeBlock code={local ? LOCAL_CODE : PROVIDER_CODE} />}
    />
  );
}

/* ═══════════════════════════════════════════════════════════ 5 · lazy tree */

const LAZY_TREE_CODE = `{/* Only the roots ship with the page — \`hasChildren\` says a branch EXISTS, not what is in it. */}
const [tree, setTree] = useState([
  { id: "eng", name: "Engineering", head: "Olivia Rhye", headcount: 42, hasChildren: true },
  { id: "ops", name: "Operations", head: "Candice Wu", headcount: 11 },
]);

{/* RULE 1 — the answer must arrive as NEW rows. Sub-rows are derived when the row model is built,
    which is memoized on \`rows\` identity, so a resolver reading a cache it closes over serves its
    first answer forever. Patch the node instead; the resolver stays pure. */}
const patch = (nodes, id, next) =>
  nodes.map((n) => (n.id === id ? { ...n, ...next }
                                : n.children ? { ...n, children: patch(n.children, id, next) } : n));

const load = (id) => {
  setTree((p) => patch(p, id, { status: "loading" }));
  fetchChildren(id).then(
    (children) => setTree((p) => patch(p, id, { status: undefined, children })),
    () => setTree((p) => patch(p, id, { status: "error" }))
  );
};

{/* RULE 2 — a branch that resolves to ZERO children renders as a leaf: no chevron, nothing to
    click. So an unanswered node expands into one PLACEHOLDER row, and its cell renders the
    spinner / retry / "nothing here" where a value would go. */}
const placeholder = (parentId, kind) => ({ id: \`\${parentId}:\${kind}\`, parentId, placeholder: kind });

const expansion = (node) => {
  if (!node.hasChildren) return null;
  if (node.children) return { children: node.children.length ? node.children : [placeholder(node.id, "empty")] };
  return { children: [placeholder(node.id, node.status === "error" ? "error" : "loading")] };
};

const columns = [
  { key: "name", header: "Team", width: "grow", cell: (n) =>
      n.placeholder === "loading" ? <span className="text-tertiary">Loading…</span> :
      n.placeholder === "error"   ? <Button variant="link" size="sm" onClick={() => load(n.parentId)}>Retry</Button> :
      n.placeholder === "empty"   ? <span className="text-tertiary">No sub-teams</span> :
      n.name },
  { key: "head", header: "Head", cell: (n) => (n.placeholder ? null : n.head) },
  { key: "headcount", header: "People", align: "end", cell: (n) => (n.placeholder ? null : n.headcount) },
];

{/* RULE 3 — the fetch hangs off \`onExpandedChange\`, because expansion is ENGINE state. It
    receives the WHOLE expanded set (not a delta) and fires on collapse too, so the
    already-answered check IS the cache. */}
const table = useTable({
  rows: tree,
  columns,
  getRowId: (n) => n.id,
  expansion,
  onExpandedChange: (ids) => {
    for (const id of ids) {
      const node = find(tree, id);
      if (node?.hasChildren && !node.children && node.status !== "loading") load(id);
    }
  },
});

<Table table={table} size="sm" />`;

function LazyTreeScene() {
  const [tree, setTree] = React.useState<TeamNode[]>(TEAM_ROOTS);
  const [fail, setFail] = React.useState(false);

  const load = React.useCallback(
    (id: string) => {
      setTree((prev) => patchTeam(prev, id, { status: "loading" }));
      setTimeout(() => {
        setTree((prev) => patchTeam(prev, id, fail ? { status: "error" } : { status: undefined, children: TEAM_SERVER[id] ?? [] }));
      }, 800);
    },
    [fail]
  );

  const columns = React.useMemo<TableColumns<TeamNode, "name" | "head" | "headcount">>(
    () => [
      {
        key: "name",
        header: "Team",
        width: "grow",
        cell: (node) =>
          node.placeholder === "loading" ? (
            <span className="flex items-center gap-2 text-tertiary">
              <LoaderIcon aria-hidden="true" className="size-4 animate-spin" /> Loading…
            </span>
          ) : node.placeholder === "error" ? (
            <span className="flex items-center gap-1 text-error-primary">
              Couldn&rsquo;t load
              <Button variant="link" size="sm" onClick={() => load(node.parentId ?? "")}>
                Retry
              </Button>
            </span>
          ) : node.placeholder === "empty" ? (
            <span className="text-tertiary">No sub-teams</span>
          ) : (
            node.name
          ),
      },
      { key: "head", header: "Head", cell: (node) => (node.placeholder ? null : node.head) },
      { key: "headcount", header: "People", align: "end", cell: (node) => (node.placeholder ? null : node.headcount) },
    ],
    [load]
  );

  const table = useTable({
    rows: tree,
    columns,
    getRowId: (node) => node.id,
    expansion: teamExpansion,
    onExpandedChange: (ids) => {
      // Fetch once, on first open — re-opening an answered branch must not hit the network again.
      for (const id of ids) {
        const node = findTeam(tree, id);
        if (node?.hasChildren && !node.children && node.status !== "loading") load(id);
      }
    },
  });

  return (
    <TableStory
      title="Lazy tree — children fetched on expand"
      description={
        <>
          The roots are all the page ships with. Open <strong>Engineering → Web</strong> to fetch two levels deep; <strong>Sales</strong> answers with an empty
          list. Three rules make it work — they are the comments in the snippet, and the reasoning is in <C>docs/components/table.md</C>.
        </>
      }
      preview={<Table table={table} size="sm" />}
      controls={
        <>
          <ControlToggle label="Next fetch fails" checked={fail} onChange={setFail} />
          <Readout label="Branches fetched" value={String(countFetched(tree))} />
          <Readout label="In flight" value={String(countLoading(tree))} />
          <Button
            size="sm"
            variant="secondary"
            className="self-end"
            onClick={() => {
              setTree(TEAM_ROOTS);
              table.collapseAll();
            }}
          >
            Collapse + forget
          </Button>
          <Note className="col-span-full">
            A detail panel needs none of this — it is mounted only while its row is open, so a plain effect inside it is the trigger. A tree is the opposite:
            the rows exist in the engine whether or not you can see them.
          </Note>
        </>
      }
      footer={<CodeBlock code={LAZY_TREE_CODE} />}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════ the section */

export function TableScenes() {
  return (
    <div className="flex flex-col gap-10">
      <TeamRosterScene />
      <ApprovalsScene />
      <ServerSideScene />

      <Category
        divider="bottom"
        title="Integration & gotchas"
        description="Two things that are genuinely hard to get right on top of any table, with the shape that works and the shape that quietly loses data."
      />
      <EditableCellsScene />
      <LazyTreeScene />
    </div>
  );
}
