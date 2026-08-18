import * as React from "react";

import {
  Button,
  Table,
  useTable,
  type RowActions,
  type TableColumns,
  type TableProps,
  type TableSize,
  type TableRowHover,
  type PanelDividers,
  type TableTreatment,
  type UseTableOptions,
} from "../../src";
import { CopyIcon, DownloadIcon, PencilIcon, PlusIcon, TrashIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav, type SectionNavItem } from "../ui/SectionNav";

import { TableCapabilities } from "./table-capabilities";
import { TableScenes } from "./table-scenes";
import {
  Aside,
  C,
  EMPTY_MEMBERS,
  MEMBERS,
  MEMBERS_3,
  MEMBERS_5,
  MEMBER_COLUMNS,
  MemberIdentity,
  Note,
  Readout,
  StatusBadge,
  TableStory,
  type Member,
} from "./table-shared";

/**
 * The Table page, in the order a developer actually asks the questions:
 *
 *   1 playground     — drive every prop at once, then the one contract behind that snippet
 *   2 capabilities   — ONE block per feature, so "how do I pin a column?" is one click
 *   3 why            — the three decisions where the WRONG thing is still spellable. History of an
 *                      API the type now rejects belongs in docs/api-policy.md, not on this page:
 *                      a past-tense post-mortem reads as a live bug for the two seconds that matter
 *   4 real screens   — the compositions, plus the two integration gotchas
 *   5 reference      — the variant/state matrix, light AND dark
 *
 * Capabilities and scenes live in `table-capabilities.tsx` / `table-scenes.tsx`; the shared domain
 * is `table-shared.tsx`. This file is the shell, the kitchen sink, the "why", and the appendix.
 */

/* Module-level: `SectionNav` re-subscribes on identity, and an inline array changes every render. */
const SECTIONS: readonly SectionNavItem[] = [
  { id: "playground", label: "Playground" },
  { id: "columns", label: "Columns" },
  { id: "toolbar", label: "Toolbar & filters" },
  { id: "rows", label: "Rows & interaction" },
  { id: "layout", label: "Layout & states" },
  { id: "why", label: "Why it's built this way" },
  { id: "scenes", label: "Real screens" },
  { id: "reference", label: "Reference" },
];

const TABLE_LABELS_NOTE =
  "The largest scope in the library — 28 strings. Every row checkbox is named “Select row”, the header's is “Select all rows on this page”, and the selection count is a live region. None of it is visible in a screenshot, and none of it was reachable before this seam existed.";

const TABLE_LABELS_CODE = `import { JenosizeUIProvider, Table, useTable } from "jenosize-ui";

<JenosizeUIProvider
  labels={{
    table: {
      selectAll: "เลือกทุกแถว",
      selectRow: "เลือกแถว",
      search: "ค้นหา",
      sortBy: "เรียงตาม",
      emptyTitle: "ยังไม่มีข้อมูล",
      clearFilters: "ล้างตัวกรอง",
      // A live region: Thai has no plural form, so one branch replaces English's two.
      selectionCount: (c) => \`เลือกแล้ว \${c.count} แถว\`,
      emptySearch: (c) => \`ไม่พบแถวที่ตรงกับ “\${c.query}”\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* Resolved once and threaded into the cells, the toolbar and card mode — one scope for the
    whole family, so a row's checkbox and its mobile card never disagree. */}
<Table table={table} labels={{ selectRow: "เลือกแถว" }} toolbar={{ search: true }} />`;

export function TablePage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Table"
        description="A data table: columns describe the shape, rows are your own objects. Sorting, filtering, selection and pagination work with no wiring — and the state invariants everyone gets wrong live in useTable, not in your page."
        importLine='import { Table, useTable } from "jenosize-ui"'
      />

      <SectionNav sections={SECTIONS} />

      <KitchenSink />

      <TableCapabilities />

      <section id="why" className="flex scroll-mt-28 flex-col gap-10">
        <Category
          divider="bottom"
          title="Why it's built this way"
          description="Three decisions that look arbitrary until you try to write the other thing — which you still can. Each block is a mistake the type cannot catch for you."
        />
        <PaginateVsPaginationBlock />
        <NoCompoundPartsBlock />
        <InvariantsBlock />
      </section>

      <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
        <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />
        <TableScenes />
      </section>

      <section id="reference" className="flex scroll-mt-28 flex-col gap-8">
        <Category
          divider="bottom"
          title="Reference"
          description="The variant and state matrix, in one place. Toggle each block to dark — all of it is owed in both themes. Axes with their own interactive block above (width, pin, overflow, align, filters, expansion) are not repeated here."
        />
        <ReferenceGrid />
      </section>
      <LabelsBlock note={TABLE_LABELS_NOTE} code={TABLE_LABELS_CODE} />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════ 1 · kitchen sink */

const SIZES: TableSize[] = ["sm", "md"];
const TREATMENTS: TableTreatment[] = ["divided", "striped"];
/** The chrome seams — the library-wide rule vocabulary, plus the named off state. NOT the body
 *  rows: those are `treatment`, because "rules vs stripes" is a different question. */
const TABLE_DIVIDERS: PanelDividers[] = ["line", "dot", "dashed", "none"];
const SELECTIONS = ["none", "single", "multiple"] as const;
/** Row-action COMPOSITIONS, not variants — presentation is per slot now, so the interesting axis is
 *  what a row is made OF. A select rather than a checkbox set, because the order of the slots is the
 *  composition and a checkbox set cannot express it. */
const ACTION_PRESETS = ["none", "icons", "mixed", "menu"] as const;
const RESPONSIVE = ["scroll", "cards"] as const;
const ROW_HOVERS = ["highlight", "none"] as const;
/** The `rowClick` union. `handler` stands in for the function member — the other three ARE the
 *  literal values. `select` rides on whatever the `selection` control says (set it to `none` and
 *  the rows go inert, with a dev-warn — that IS the behaviour); `expand` adds an `expansion` to the
 *  engine, since a table with nothing to disclose has nothing for a row click to toggle. */
const ROW_CLICKS = ["none", "select", "expand", "handler"] as const;

/** The kitchen sink paginates in 8s, so the footer's select has to offer 8. */
const PAGE_SIZE_OPTIONS = [8, 16, 24, 48];

/** With filters declared on the columns. */
const SINK_COLUMNS = MEMBER_COLUMNS;

/** The same five columns with every `filter` removed — the toggle swaps the SET, because that is
 *  where a filter is declared. A "filters" flag on the toolbar would be a lie. */
const SINK_COLUMNS_NO_FILTER: TableColumns<Member, "name" | "status" | "role" | "email" | "seats"> = [
  {
    key: "name",
    header: "Name",
    sortable: true,
    width: "grow",
    cardPriority: "primary",
    cell: (row) => <MemberIdentity row={row} />,
    value: (row) => row.name,
  },
  { key: "status", header: "Status", sortable: true, cell: (row) => <StatusBadge status={row.status} />, value: (row) => row.status },
  { key: "role", header: "Role", sortable: true, tooltip: "What this member can do in the workspace." },
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", sortable: true, align: "end" },
];

interface SinkState {
  size: TableSize;
  treatment: TableTreatment;
  dividers: PanelDividers;
  rowHover: TableRowHover;
  selection: (typeof SELECTIONS)[number];
  actions: (typeof ACTION_PRESETS)[number];
  responsive: (typeof RESPONSIVE)[number];
  filters: boolean;
  toolbar: boolean;
  header: boolean;
  bulk: boolean;
  rowClick: (typeof ROW_CLICKS)[number];
  disabled: boolean;
  pagination: boolean;
  sticky: boolean;
  loading: boolean;
  empty: boolean;
  error: boolean;
}

const COLUMNS_WITH_FILTERS = `const columns = [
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
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", sortable: true, align: "end", filter: { kind: "number", label: "Seats" } },
];`;

const COLUMNS_WITHOUT_FILTERS = `{/* no \`filter\` on any column ⇒ no filter controls in the toolbar. Filters are declared
    HERE, on the column — never as a toolbar prop. */}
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
    cell: (r) => {
      const tone = { active: "success", invited: "warning", archived: "neutral" }[r.status];
      return <Badge size="sm" shape="pill" color={tone} leading={<Indicator size="sm" color={tone} />}>{r.status}</Badge>;
    } },
  { key: "role", header: "Role", sortable: true,
    tooltip: "What this member can do in the workspace." },
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", sortable: true, align: "end" },
];`;

/**
 * The three row-action compositions the control offers, each as a resolver PLUS the source that
 * reproduces it. Preview and code-gen read the same entry, side by side, so a change to one that
 * misses the other is visible in a single screenful rather than 500 lines apart.
 *
 * `mixed` is the point of the API and so the default: presentation lives on the SLOT, which is what
 * lets one row read icon · icon · link · menu. There is no `max` and nothing collapses — the row
 * shows exactly these four controls.
 */
const ROW_ACTION_PRESETS: Record<"icons" | "mixed" | "menu", { actions: RowActions<Member>; code: string }> = {
  icons: {
    actions: (row) => [
      { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
      {
        display: "icon",
        label: "Delete",
        icon: <TrashIcon />,
        color: "error",
        onClick: () => {},
        confirm: { title: `Delete ${row.name}?`, confirmLabel: "Delete" },
      },
    ],
    code: `  rowActions={(r) => [
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
      confirm: { title: \`Delete \${r.name}?\`, confirmLabel: "Delete" } },
  ]}`,
  },
  mixed: {
    actions: (row) => [
      { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
      { display: "icon", label: "Duplicate", icon: <CopyIcon />, onClick: () => {} },
      { display: "link", label: "View profile", href: `/members/${row.id}` },
      {
        display: "menu",
        items: [
          { label: "Resend invite", onClick: () => {} },
          { separator: true },
          { label: "Delete", color: "error", onClick: () => {}, confirm: { title: `Delete ${row.name}?`, confirmLabel: "Delete" } },
        ],
      },
    ],
    code: `  rowActions={(r) => [
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Duplicate", icon: <CopyIcon />, onClick: () => duplicate(r) },
    { display: "link", label: "View profile", href: \`/members/\${r.id}\` },
    { display: "menu", items: [
      { label: "Resend invite", onClick: () => invite(r) },
      { separator: true },
      { label: "Delete", color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, confirmLabel: "Delete" } },
    ] },
  ]}`,
  },
  menu: {
    actions: (row) => [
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
            confirm: { title: `Delete ${row.name}?`, confirmLabel: "Delete" },
          },
        ],
      },
    ],
    code: `  rowActions={(r) => [
    { display: "menu", items: [
      { label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
      { separator: true },
      { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, confirmLabel: "Delete" } },
    ] },
  ]}`,
  },
};

/**
 * Serialized from the SAME state object the preview spreads, so the two cannot drift.
 *
 * The page this replaced emitted 8 props here while its preview passed 15 — `title`, `badge`,
 * `description`, `caption`, `stickyHeader`, `maxHeight` and `bulkActions` had no source anywhere,
 * and the Sticky-header toggle changed the preview and not the code.
 */
function buildTableCode(state: SinkState) {
  const rows = state.empty
    ? "const rows = [];"
    : `const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia0@example.com", status: "active",
    role: "Admin", seats: 1 },
  { id: "2", name: "Phoenix Baker", email: "phoenix1@example.com", status: "invited",
    role: "Admin", seats: 2 },
  { id: "3", name: "Lana Steiner", email: "lana2@example.com", status: "archived",
    role: "Member", seats: 3 },
];`;

  // ONE line for paging, because it is ONE option: `false` carries no settings, so the old
  // "defaultPageSize + paginate: false" pair cannot even be printed any more.
  const engineLines = [
    "  rows,",
    "  columns,",
    "  getRowId: (r) => r.id,",
    state.pagination ? "  paginate: { defaultPageSize: 8 }," : "  paginate: false,   // no slicing — every row renders",
  ];
  if (state.selection !== "none") engineLines.push(`  selection: "${state.selection}",`);
  if (state.rowClick === "expand") {
    engineLines.push(`  expansion: (r) => ({ detail: <p>Last active {r.lastActive} · {r.plan} plan</p> }),`);
  }
  if (state.disabled) engineLines.push(`  disabledRows: (r) => r.status === "archived",`);

  const view: string[] = ["  table={table}"];
  if (state.size !== "md") view.push(`  size="${state.size}"`);
  if (state.treatment !== "divided") view.push(`  treatment="${state.treatment}"`);
  if (state.dividers !== "line") view.push(`  dividers="${state.dividers}"`);
  if (state.rowHover !== "highlight") view.push(`  rowHover="${state.rowHover}"`);
  if (state.header) {
    view.push(
      `  title="Team members"`,
      "  badge={rows.length}",
      `  description="Manage who has access to this workspace."`,
      `  caption="Team members"`,
      `  headerActions={
    <div className="flex gap-2">
      <Button size="sm" variant="secondary" leading={<DownloadIcon />}>Export</Button>
      <Button size="sm" leading={<PlusIcon />}>Invite</Button>
    </div>
  }`
    );
  }
  if (state.toolbar) view.push(`  toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}`);
  if (state.bulk) {
    view.push(`  bulkActions={[
    { label: "Archive", onClick: (ids) => archive([...ids]) },
    { label: "Delete", color: "error", onClick: (ids) => remove([...ids]),
      confirm: { title: "Delete selected members?", confirmLabel: "Delete" } },
  ]}`);
  }
  if (state.actions !== "none") view.push(ROW_ACTION_PRESETS[state.actions].code);
  /* `open` is deliberately NOT defined in the snippet: a stub body would be fiction (the preview
   * does nothing), so the comment names it as the reader's instead. */
  if (state.rowClick === "handler") {
    view.push("  // `open` is your own — a router push, a drawer, a details panel", "  rowClick={(r) => open(r.id)}");
  } else if (state.rowClick !== "none") view.push(`  rowClick="${state.rowClick}"`);
  if (state.responsive !== "scroll") view.push(`  responsive="${state.responsive}"`);
  if (state.sticky) view.push("  stickyHeader", "  maxHeight={420}");
  if (state.pagination) view.push("  pagination", `  pageSizeOptions={[${PAGE_SIZE_OPTIONS.join(", ")}]}`);
  if (state.loading) view.push("  loading", "  loadingRows={5}");
  if (state.error) view.push(`  error="Couldn't load members"`, "  onRetry={refetch}");

  return `${rows}

${state.filters ? COLUMNS_WITH_FILTERS : COLUMNS_WITHOUT_FILTERS}

const table = useTable({
${engineLines.join("\n")}
});

<Table
${view.join("\n")}
/>`;
}

function KitchenSink() {
  const [state, setState] = React.useState<SinkState>({
    size: "md",
    treatment: "divided",
    dividers: "line",
    rowHover: "highlight",
    selection: "multiple",
    actions: "mixed",
    responsive: "scroll",
    filters: true,
    toolbar: true,
    header: true,
    bulk: true,
    rowClick: "none",
    disabled: false,
    pagination: true,
    sticky: false,
    loading: false,
    empty: false,
    error: false,
  });

  // One updater, so a control can never set a field the code generator does not read.
  const set = React.useCallback(<K extends keyof SinkState>(key: K, value: SinkState[K]) => setState((prev) => ({ ...prev, [key]: value })), []);

  const disabledRows = React.useMemo(() => (state.disabled ? (row: Member) => row.status === "archived" : undefined), [state.disabled]);

  /* `rowClick="expand"` has to have something to disclose, so picking it gives every row a detail
   * panel. Memoised on the flag: a new resolver identity on every render re-derives the tree. */
  const expansion = React.useMemo(
    () =>
      state.rowClick === "expand"
        ? (row: Member) => ({
            detail: (
              <p className="text-sm text-tertiary">
                Last active {row.lastActive} · {row.plan} plan
              </p>
            ),
          })
        : undefined,
    [state.rowClick]
  );

  const table = useTable({
    rows: state.empty ? EMPTY_MEMBERS : MEMBERS,
    columns: state.filters ? SINK_COLUMNS : SINK_COLUMNS_NO_FILTER,
    getRowId: (row) => row.id,
    selection: state.selection,
    expansion,
    disabledRows,
    // Slicing and the footer move together here on purpose; the "Why" section below is where the
    // two are pulled apart.
    paginate: state.pagination ? { defaultPageSize: 8 } : false,
  });

  return (
    <section id="playground" className="flex scroll-mt-28 flex-col gap-4">
      <Category
        divider="bottom"
        title="Playground"
        description="Every prop, live, over 48 rows — and the snippet below is generated from the same state the preview renders from."
      />
      <TableStory
        title="The whole surface, one control at a time"
        description="Start here to find the prop you want, then read its own block below for what it costs and where it bites."
        preview={
          <Table
            table={table}
            size={state.size}
            treatment={state.treatment}
            dividers={state.dividers}
            rowHover={state.rowHover}
            title={state.header ? "Team members" : undefined}
            badge={state.header ? (state.empty ? 0 : MEMBERS.length) : undefined}
            description={state.header ? "Manage who has access to this workspace." : undefined}
            caption={state.header ? "Team members" : undefined}
            headerActions={
              state.header ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" leading={<DownloadIcon />}>
                    Export
                  </Button>
                  <Button size="sm" leading={<PlusIcon />}>
                    Invite
                  </Button>
                </div>
              ) : undefined
            }
            toolbar={state.toolbar ? { search: { placeholder: "Search members" }, columnVisibility: true } : undefined}
            bulkActions={
              state.bulk
                ? [
                    { label: "Archive", onClick: () => {} },
                    { label: "Delete", color: "error", onClick: () => {}, confirm: { title: "Delete selected members?", confirmLabel: "Delete" } },
                  ]
                : undefined
            }
            rowActions={state.actions === "none" ? undefined : ROW_ACTION_PRESETS[state.actions].actions}
            rowClick={state.rowClick === "handler" ? () => {} : state.rowClick}
            responsive={state.responsive}
            stickyHeader={state.sticky}
            maxHeight={state.sticky ? 420 : undefined}
            pagination={state.pagination}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            loading={state.loading}
            loadingRows={5}
            error={state.error ? "Couldn't load members" : undefined}
            onRetry={state.error ? () => set("error", false) : undefined}
          />
        }
        controls={
          <>
            <ControlSelect label="Size" value={state.size} options={SIZES} onChange={(v) => set("size", v)} />
            <ControlSelect label="Treatment" value={state.treatment} options={TREATMENTS} onChange={(v) => set("treatment", v)} />
            <ControlSelect label="Dividers (chrome seams)" value={state.dividers} options={TABLE_DIVIDERS} onChange={(v) => set("dividers", v)} />
            <ControlSelect label="Row hover" value={state.rowHover} options={ROW_HOVERS} onChange={(v) => set("rowHover", v)} />
            <ControlSelect label="Selection" value={state.selection} options={SELECTIONS} onChange={(v) => set("selection", v)} />
            <ControlSelect label="Row actions" value={state.actions} options={ACTION_PRESETS} onChange={(v) => set("actions", v)} />
            <ControlSelect label="Responsive" value={state.responsive} options={RESPONSIVE} onChange={(v) => set("responsive", v)} />
            <ControlSelect label="Row click" value={state.rowClick} options={ROW_CLICKS} onChange={(v) => set("rowClick", v)} />
            <ControlToggle label="Column filters" checked={state.filters} onChange={(v) => set("filters", v)} />
            <ControlToggle label="Toolbar" checked={state.toolbar} onChange={(v) => set("toolbar", v)} />
            <ControlToggle label="Card header" checked={state.header} onChange={(v) => set("header", v)} />
            <ControlToggle label="Bulk actions" checked={state.bulk} onChange={(v) => set("bulk", v)} />
            <ControlToggle label="Disabled rows" checked={state.disabled} onChange={(v) => set("disabled", v)} />
            <ControlToggle label="Pagination" checked={state.pagination} onChange={(v) => set("pagination", v)} />
            <ControlToggle label="Sticky header" checked={state.sticky} onChange={(v) => set("sticky", v)} />
            <ControlToggle label="Loading" checked={state.loading} onChange={(v) => set("loading", v)} />
            <ControlToggle label="Empty" checked={state.empty} onChange={(v) => set("empty", v)} />
            <ControlToggle label="Error" checked={state.error} onChange={(v) => set("error", v)} />
          </>
        }
        footer={<CodeBlock code={buildTableCode(state)} />}
      />
      <DataChannelBlock />
    </section>
  );
}

/** Not a "why", an API fact — and the first question the generated snippet above raises: those are
 *  two statements because the contract has no one-statement form. */
function DataChannelBlock() {
  return (
    <ExampleBlock
      className="mt-6"
      title="table — the only data channel"
      description="Required, and the only way in. <Table> takes no rows, columns, getRowId, expansion, manual, rowCount or selection of its own — the type rejects every one of them, so the view can never be told something the engine disagrees with."
      code={`{/* ✓ two statements, one owner */}
const table = useTable({ rows, columns, getRowId: (r) => r.id, selection: "multiple" });
<Table table={table} pagination />

{/* ✗ every one of these is a type error — there is no second channel to disagree with */}
<Table table={table} rows={rows} />
<Table table={table} columns={columns} />
<Table table={table} getRowId={(r) => r.slug} />
<Table table={table} manual rowCount={500} />

{/* the instance carries whatever the view needs, so the view never has to be told twice */}
table.columns; table.expansion; table.disabledRows; table.getRowId; table.isTree;`}
    >
      <Note className="w-full">
        What it costs you, paid deliberately: two statements instead of one, and a small child component to render tables in a <C>.map()</C> — a hook cannot be
        called there, so it is one <C>useTable</C> per <C>{"<Table>"}</C>. Same shape as <C>{"const [form, Form] = useForm()"}</C>. Enforced by{" "}
        <C>pnpm state:check</C>.
      </Note>
    </ExampleBlock>
  );
}

/* ═══════════════════════════════════════════════════════════════════ 3 · why */

const PAGINATE_CASES = [
  { value: "omitted", label: "pagination omitted" },
  { value: "no-paginate", label: "paginate: false" },
  { value: "explicit-false", label: "pagination={false}" },
] as const;
type PaginateCase = (typeof PAGINATE_CASES)[number]["value"];

const PAGINATE_NOTE: Record<PaginateCase, React.ReactNode> = {
  omitted: (
    <>
      The engine slices (that is its default), and the footer appears <strong>even though nobody asked for it</strong> — because a table that is currently
      hiding rows must offer a way to reach them. Without this rule a <C>useTable()</C> left on its defaults rendered rows 1–10 of 500 with no pager and no
      warning.
    </>
  ),
  "no-paginate": (
    <>
      <C>paginate: false</C> is the <strong>engine</strong> saying &ldquo;do not slice&rdquo;. All 48 rows render and there is nothing to page, so no footer
      appears. This is the honest way to turn pagination off.
    </>
  ),
  "explicit-false": (
    <>
      ✗ You asked for the footer to be gone <em>explicitly</em>, so it is — but the engine is still slicing. <strong>40 rows are unreachable</strong> and
      nothing warns. This is the one combination to avoid, and the reason the two names are different.
    </>
  ),
};

function PaginateVsPaginationBlock() {
  const [choice, setChoice] = React.useState<PaginateCase>("omitted");

  const table = useTable({
    rows: MEMBERS,
    columns: MEMBER_COLUMNS,
    getRowId: (row) => row.id,
    paginate: choice === "no-paginate" ? false : { defaultPageSize: 8 },
  });

  return (
    <TableStory
      title="paginate (engine) vs pagination (view)"
      description={
        <>
          Two names because only one of them is about looks. <C>paginate</C> on the hook decides whether rows are <strong>sliced</strong>; <C>pagination</C> on
          the view decides whether the <strong>footer</strong> is drawn. The reconciliation is one rule, and you can watch it here.
        </>
      }
      stageClassName="max-h-[420px] overflow-y-auto"
      preview={<Table table={table} size="sm" pagination={choice === "explicit-false" ? false : undefined} pageSizeOptions={PAGE_SIZE_OPTIONS} />}
      controls={
        <>
          <ControlSelect label="Configuration" value={choice} options={PAGINATE_CASES} onChange={setChoice} />
          <Readout label="Rows rendered" value={`${table.rows.length} of ${MEMBERS.length}`} />
          <Readout label="Footer" value={choice === "explicit-false" ? "hidden" : choice === "no-paginate" ? "nothing to page" : "shown"} />
          <Note className="col-span-full">{PAGINATE_NOTE[choice]}</Note>
        </>
      }
      footer={
        <CodeBlock
          code={
            choice === "no-paginate"
              ? `{/* the ENGINE does not slice — so there is nothing for a footer to do */}
const table = useTable({ rows, columns, getRowId: (r) => r.id, paginate: false });

<Table table={table} size="sm" />`
              : choice === "explicit-false"
                ? `const table = useTable({ rows, columns, getRowId: (r) => r.id, paginate: { defaultPageSize: 8 } });

{/* ✗ the engine still slices; you only removed the way out. 40 rows unreachable. */}
<Table table={table} size="sm" pagination={false} />`
                : `const table = useTable({ rows, columns, getRowId: (r) => r.id, paginate: { defaultPageSize: 8 } });

{/* \`pagination\` omitted — but the table is hiding rows, so the pager is drawn anyway.
    \`pageSizeOptions\` still has to contain 8, or the select it draws reads "10". */}
<Table table={table} size="sm" pageSizeOptions={[8, 16, 24, 48]} />`
          }
        />
      }
    />
  );
}

function NoCompoundPartsBlock() {
  return (
    <ExampleBlock
      title="No compound parts — a cell is data → node, not structure"
      description="There is no Table.Row, Table.Cell or Table.Header, no renderRow, no children append slot and no per-internal className. Three props are functions, and all three answer the same narrow question: what does this say? Never: how is the table built?"
      code={`{/* the three render functions — data in, node out */}
{ key: "status", cell: (row) => <Badge>{row.status}</Badge> }        // what a CELL says
expansion:  (row) => ({ detail: <p>{row.summary}</p> })              // what a PANEL says
rowActions:  (row) => [{ display: "icon", label: "Edit", icon: <PencilIcon /> }]  // what the ACTIONS are

{/* everything structural is a bounded prop, so there is exactly one way to write it */}
<Table
  table={table}
  title="…" badge={…} description="…" headerActions={…}
  toolbar={{ search: true, columnVisibility: true, actions: … }}
  bulkActions={[…]}
  pagination
  treatment="striped"
  responsive="cards"
/>`}
    >
      <div className="grid w-full gap-4 lg:grid-cols-2">
        <Aside title="Why width, not freedom">
          <p>
            A parts namespace gives two inconsistent ways to write the same table, and the second one has to re-implement sorting, selection and the a11y tree
            by hand. Bounding it means the accessible name, the <C>aria-sort</C>, the <C>colSpan</C> under a hidden column and the focus ring are the
            library&rsquo;s problem, permanently.
          </p>
        </Aside>
        <Aside title="What is deliberately missing">
          <p>
            No multi-column sort (it needs a sort-priority UI nothing here has earned), no group-by or aggregation, no column resize or reorder, no
            virtualisation yet, and selecting a parent does not select its children — &ldquo;delete these 3 rows&rdquo; must not silently mean 3 + 47
            descendants.
          </p>
        </Aside>
      </div>
    </ExampleBlock>
  );
}

const INVARIANTS = [
  "filter / query / pageSize changes → the page resets to 1",
  "sort changes → the page is preserved (re-ordering is not re-scoping)",
  "the filtered set shrinks → the page clamps, floor 1, never a blank grid",
  "filter / query changes → the selection clears (a page turn and a sort do NOT — same set)",
  "select-all means THIS page, with an explicit “Select all N” escalation",
];

function InvariantsBlock() {
  const table = useTable({ rows: MEMBERS, columns: MEMBER_COLUMNS, getRowId: (row) => row.id, paginate: { defaultPageSize: 5 }, selection: "multiple" });

  return (
    <TableStory
      title="The five invariants — try to break them"
      description={
        <>
          These are the bugs every hand-rolled table ships. They are handled once, inside <C>useTable</C>, and unit-tested without rendering — so they apply to
          the toolbar, to the pager, and to any control of your own that drives the same instance.
        </>
      }
      preview={<Table table={table} size="sm" toolbar={{ search: { placeholder: "Search" } }} pagination pageSizeOptions={[5, 10, 25]} />}
      controls={
        <>
          <Readout label="Page" value={`${table.page} of ${table.pageCount}`} />
          <Readout label="Rows after filter" value={String(table.totalRows)} />
          <Readout label="Selected" value={String(table.selection.size)} />
          <Readout label="Sort" value={table.sort ? `${table.sort.key} ${table.sort.dir}` : "none"} />
          <div className="col-span-full flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => table.setPage(8)}>
              setPage(8)
            </Button>
            <Button size="sm" variant="secondary" onClick={table.togglePage}>
              togglePage()
            </Button>
            <Button size="sm" variant="secondary" onClick={() => table.setFilter("status", { kind: "facet", values: ["archived"] })}>
              setFilter(status: archived)
            </Button>
            <Button size="sm" variant="secondary" onClick={() => table.toggleSort("seats")}>
              toggleSort(&quot;seats&quot;)
            </Button>
            <Button size="sm" variant="secondary" onClick={table.clearFilters}>
              clearFilters()
            </Button>
          </div>
          <ol className="col-span-full flex list-decimal flex-col gap-1 pl-5 text-sm text-tertiary">
            {INVARIANTS.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <Note className="col-span-full">
            The sequence that proves it: <strong>setPage(8)</strong> → <strong>togglePage()</strong> to select that page → <strong>setFilter</strong>. The page
            snaps to 1 and the selection empties, because the filter described a set that no longer exists. Then <strong>toggleSort</strong>, and the pager:
            both leave the page number and the selection alone — re-ordering and re-windowing are not re-scoping, so the ids still mean something.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  paginate: { defaultPageSize: 5 },
  selection: "multiple",
});

{/* read and drive the same state your toolbar and pager are using — the invariants
    apply to your own controls for free */}
table.setPage(8);                                                     // → selection kept (a window, not a scope)
table.togglePage();
table.setFilter("status", { kind: "facet", values: ["archived"] });   // → page 1, selection cleared
table.toggleSort("seats");                                            // → page preserved, selection kept
table.clearFilters();

{/* ✗ never reach for setPage(1) next to a setFilter. If that is ever needed it is a bug
    in useTable, not something to patch at the call site. */}

<Table table={table} size="sm" toolbar={{ search: true }} pagination pageSizeOptions={[5, 10, 25]} />`}
        />
      }
    />
  );
}

/* ═════════════════════════════════════════════════════════════ 5 · reference */

const REF_COLUMNS: TableColumns<Member, "name" | "role" | "seats"> = [
  { key: "name", header: "Name", width: "grow" },
  { key: "role", header: "Role" },
  { key: "seats", header: "Seats", align: "end" },
];

/** One `useTable()` per table — a hook cannot be called inside a `.map()`. */
function RefTable<Row, K extends string>({ options, ...view }: { options: UseTableOptions<Row, K> } & Omit<TableProps<Row, K>, "table">) {
  const table = useTable<Row, K>(options);
  return <Table table={table} {...view} />;
}

function ReferenceGrid() {
  const small = { rows: MEMBERS_3, columns: REF_COLUMNS, getRowId: (r: Member) => r.id };
  const five = { rows: MEMBERS_5, columns: REF_COLUMNS, getRowId: (r: Member) => r.id };
  const none = { rows: EMPTY_MEMBERS, columns: REF_COLUMNS, getRowId: (r: Member) => r.id };
  // Seeded with a query that matches nothing, so the filtered-to-empty copy is on screen without
  // the reader having to type it.
  const noMatch = { ...small, defaultQuery: "Stripe" };
  const many = { rows: MEMBERS, columns: REF_COLUMNS, getRowId: (r: Member) => r.id, paginate: { defaultPageSize: 5 } };

  return (
    <div className="flex flex-col gap-8">
      <ExampleBlock
        title="Sizes"
        description="sm — 36px header / 56px rows · md — 44 / 72 (the default). Header and body pad from ONE value at each size, so the columns line up."
        code={`const table = useTable({ rows, columns, getRowId: (r) => r.id });

{/* sm */}
<Table table={table} size="sm" />

{/* md — default */}
<Table table={table} />`}
      >
        <div className="flex w-full flex-col gap-6">
          {SIZES.map((s) => (
            <RefTable key={s} options={small} size={s} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Treatments"
        description="Hairline dividers or alternating fills. ONE union — never a `zebra` boolean, because only one can win. Stripe parity is computed from the data index, not `odd:`, so it survives sorting and paging."
        code={`{/* divided — default */}
<Table table={table} treatment="divided" />

{/* striped */}
<Table table={table} treatment="striped" />`}
      >
        <div className="flex w-full flex-col gap-6">
          {TREATMENTS.map((t) => (
            <RefTable key={t} options={five} treatment={t} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Selection modes"
        description="multiple gives a checkbox column plus select-all; single gives radios and NO select-all — there is nothing to select all of. A selected row is tinted, deliberately not the same colour as hover, so selection stays visible under the pointer."
        code={`{/* multiple — checkbox column + select-all header */}
const multi = useTable({ rows, columns, getRowId: (r) => r.id, selection: "multiple" });
<Table table={multi} />

{/* single — radios, no select-all */}
const one = useTable({ rows, columns, getRowId: (r) => r.id, selection: "single" });
<Table table={one} />`}
      >
        <div className="flex w-full flex-col gap-6">
          {(["multiple", "single"] as const).map((s) => (
            <RefTable key={s} options={{ ...small, selection: s }} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Row actions — one array, one display per slot"
        description="rowActions IS the resolver, and each slot says how it draws itself: icon — a bare glyph button, the densest · link — a text button, when the verb matters more than the space · menu — one ⋮ trigger holding DropdownMenu's whole vocabulary. Because presentation belongs to the slot and not the column, a single row can mix all three (top). An icon slot renders the glyph AS the button, so one is required there. Nothing collapses on its own — the row shows exactly what you wrote."
        code={`{/* mixed — the point of the API: presentation is per SLOT, so one row reads icon · icon · link · menu */}
<Table
  table={table}
  rowActions={(r) => [
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Duplicate", icon: <CopyIcon />, onClick: () => duplicate(r) },
    { display: "link", label: "View profile", href: \`/members/\${r.id}\` },
    { display: "menu", items: [
      { label: "Resend invite", onClick: () => invite(r) },
      { separator: true },
      { label: "Delete", color: "error", onClick: () => remove(r) },
    ] },
  ]}
/>

{/* all icons — the densest row. \`tone\` tints the GLYPH, so Delete reads red */}
<Table
  table={table}
  rowActions={(r) => [
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r) },
  ]}
/>

{/* one menu — a single ⋮, and the trigger can name itself */}
<Table
  table={table}
  rowActions={(r) => [
    { display: "menu", label: "Member actions", items: [
      { label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
      { separator: true },
      { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r) },
    ] },
  ]}
/>`}
      >
        <div className="flex w-full flex-col gap-6">
          <RefTable
            options={small}
            size="sm"
            rowActions={(row) => [
              { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
              { display: "icon", label: "Duplicate", icon: <CopyIcon />, onClick: () => {} },
              { display: "link", label: "View profile", href: `/members/${row.id}` },
              {
                display: "menu",
                items: [{ label: "Resend invite", onClick: () => {} }, { separator: true }, { label: "Delete", color: "error", onClick: () => {} }],
              },
            ]}
          />
          <RefTable
            options={small}
            size="sm"
            rowActions={() => [
              { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
              { display: "icon", label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => {} },
            ]}
          />
          <RefTable
            options={small}
            size="sm"
            rowActions={() => [
              {
                display: "menu",
                label: "Member actions",
                items: [
                  { label: "Edit", icon: <PencilIcon />, onClick: () => {} },
                  { separator: true },
                  { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => {} },
                ],
              },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Loading holds the table's shape. Empty and filtered-to-empty are different messages — only one of them can offer Clear filters, and when a query is what found nothing, the copy names it."
        code={`const empty = useTable({ rows: [], columns, getRowId: (r) => r.id });

{/* loading — skeleton rows at the real row height */}
<Table table={empty} loading loadingRows={3} />

{/* empty — no data at all, so there is nothing to clear */}
<Table table={empty} />

{/* filtered to nothing — the copy names the query that found none */}
const filtered = useTable({ rows, columns, getRowId: (r) => r.id, defaultQuery: "Stripe" });
<Table table={filtered} toolbar={{ search: true }} />

{/* error — with a retry */}
<Table table={empty} error="Couldn't load members" onRetry={refetch} />`}
      >
        <div className="flex w-full flex-col gap-6">
          <RefTable options={none} loading loadingRows={3} />
          <RefTable options={none} />
          <RefTable options={noMatch} toolbar={{ search: true }} />
          <RefTable options={none} error="Couldn't load members" onRetry={() => {}} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Pagination variants"
        description="numbered — the full strip, when there is room for it · compact — arrows plus a readout · minimal — the bare “Page 3 of 24” that always survives. Pagination's own tiers are CONTAINER queries, so a narrow table degrades a variant on its own."
        code={`<Table table={table} pagination />              {/* numbered — the default */}
<Table table={table} pagination="compact" />
<Table table={table} pagination="minimal" />`}
      >
        <div className="flex w-full flex-col gap-6">
          {(["numbered", "compact", "minimal"] as const).map((v) => (
            <RefTable key={v} options={many} size="sm" pagination={v} pageSizeOptions={[5, 10, 25]} />
          ))}
        </div>
      </ExampleBlock>
    </div>
  );
}
