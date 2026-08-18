import * as React from "react";

import {
  Button,
  Callout,
  cn,
  ILLUSTRATION_TYPES,
  Input,
  Table,
  useTable,
  type CalloutVisual,
  type FilterValue,
  type IllustrationType,
  type RowActionSlot,
  type RowMenuItem,
  type TableColumns,
} from "../../src";
import {
  AlertCircleIcon,
  ArchiveIcon,
  CopyIcon,
  DownloadIcon,
  FolderDownIcon,
  InboxIcon,
  ExternalLinkIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  TrashIcon,
} from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";

import {
  C,
  MEMBERS,
  MEMBERS_10,
  MEMBERS_3,
  MEMBERS_5,
  MEMBERS_8,
  MEMBER_COLUMNS,
  DEPTS,
  DEPT_COLUMNS,
  deptExpansion,
  EMPTY_MEMBERS,
  MemberIdentity,
  Note,
  ORDERS,
  ORDER_COLUMNS,
  ORDER_LINES,
  Readout,
  StatusBadge,
  TableStory,
  type Member,
  type MemberKey,
  type OrderLine,
} from "./table-shared";

/**
 * The capability tour: ONE block per feature, in the order a reader meets them.
 *
 * Each block is deliberately small — a sentence, a live table, and a snippet that stands on its
 * own. The page this replaced buried `pin`, banded headers, `stickyHeader` and the card stack in a
 * single story called "Banded headers, pinned columns, sticky header, card stack", which is four
 * answers to four different questions in one box.
 */

/* ════════════════════════════════════════════════════════════════ A · COLUMNS */

/* ── A1 · cell + value ───────────────────────────────────────────────────── */

type ValueKey = "name" | "usage" | "lastActive";

function ValueColumnsBlock() {
  const [declareValue, setDeclareValue] = React.useState(true);

  const columns = React.useMemo<TableColumns<Member, ValueKey>>(
    () => [
      { key: "name", header: "Name", sortable: true, width: "grow" },
      {
        // `usage` is not a field on the row — it is composed, so there is no `row[key]` to fall
        // back on. That is exactly when `value` stops being optional.
        key: "usage",
        header: "Usage",
        align: "end",
        sortable: true,
        cell: (row) => `${row.seats} seats · ${row.storage.toFixed(2)} GB`,
        ...(declareValue && { value: (row: Member) => row.storage }),
      },
      { key: "lastActive", header: "Last active", sortable: true },
    ],
    [declareValue]
  );

  const table = useTable({ rows: MEMBERS_5, columns, getRowId: (row) => row.id });

  return (
    <TableStory
      title="cell — data in, node out"
      description={
        <>
          <C>cell</C> is a function of the row, so a column can render anything. What it cannot do is decide how the table is built — there is no{" "}
          <C>Table.Row</C>. The moment a cell stops being a plain value, sorting needs <C>value</C> to say what the column is really ordered by.
        </>
      }
      preview={<Table table={table} size="sm" />}
      controls={
        <>
          <ControlToggle label="Declare value on Usage" checked={declareValue} onChange={setDeclareValue} />
          <Readout label="Sort" value={table.sort ? `${table.sort.key} ${table.sort.dir}` : "none"} />
          <Note className="col-span-full">
            Sort <strong>Usage</strong> with the toggle off: the header cycles and the rows do not move. There is no <C>row.usage</C> to read and no{" "}
            <C>value</C> to ask, so every row compares equal. Nothing warns — this is the failure the rule exists for.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const rows = [
  { id: "1", name: "Olivia Rhye", seats: 1, storage: 1.4, lastActive: "2026-07-31" },
  { id: "2", name: "Phoenix Baker", seats: 2, storage: 2.8, lastActive: "2026-07-28" },
];

const columns = [
  { key: "name", header: "Name", sortable: true, width: "grow" },

  {/* a composed cell — there is no \`row.usage\`, so \`value\` is what sorting reads */}
  {
    key: "usage",
    header: "Usage",
    align: "end",
    sortable: true,
    cell: (r) => \`\${r.seats} seats · \${r.storage.toFixed(2)} GB\`,${
      declareValue
        ? `
    value: (r) => r.storage,`
        : `
    // value: (r) => r.storage,   ← omitted: the column sorts by nothing`
    }
  },

  { key: "lastActive", header: "Last active", sortable: true },
];

const table = useTable({ rows, columns, getRowId: (r) => r.id });

<Table table={table} size="sm" />`}
        />
      }
    />
  );
}

/* ── A2 · sortable + header tooltip ──────────────────────────────────────── */

const SORT_COLUMNS: TableColumns<Member, "name" | "role" | "seats"> = [
  { key: "name", header: "Name", sortable: true, width: "grow" },
  { key: "role", header: "Role", sortable: true, tooltip: "What this member can do in the workspace." },
  { key: "seats", header: "Seats", sortable: true, align: "end" },
];

function SortableBlock() {
  const table = useTable({ rows: MEMBERS_5, columns: SORT_COLUMNS, getRowId: (row) => row.id, defaultSort: { key: "seats", dir: "desc" } });

  return (
    <ExampleBlock
      title="sortable — three states, not two"
      description="A sortable header is a real <button> cycling ascending → descending → none, and the <th> carries aria-sort. Single column only: multi-column sort needs a sort-priority UI nothing here has earned. tooltip adds a help icon beside the label — that is the Role column."
      code={`const columns = [
  { key: "name", header: "Name", sortable: true, width: "grow" },

  {/* a help icon + Tooltip beside the header label */}
  { key: "role", header: "Role", sortable: true,
    tooltip: "What this member can do in the workspace." },

  { key: "seats", header: "Seats", sortable: true, align: "end" },
];

const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  defaultSort: { key: "seats", dir: "desc" },   // optional seed
});

<Table table={table} size="sm" />`}
    >
      <div className="flex w-full flex-col gap-3">
        <Table table={table} size="sm" />
        <div className="flex flex-wrap gap-3 text-sm">
          <Readout label="table.sort" value={table.sort ? `{ key: "${table.sort.key}", dir: "${table.sort.dir}" }` : "null"} />
          <Button size="sm" variant="secondary" onClick={() => table.setSort(null)}>
            Clear sort
          </Button>
        </div>
      </div>
    </ExampleBlock>
  );
}

/* ── A3 · align ──────────────────────────────────────────────────────────── */

const ALIGN_COLUMNS: TableColumns<Member, "name" | "plan" | "seats" | "storage"> = [
  { key: "name", header: "Name", width: "grow" },
  { key: "plan", header: "Plan" },
  { key: "seats", header: "Seats", align: "end" },
  { key: "storage", header: "Storage", align: "end", cell: (row) => `${row.storage.toFixed(2)} GB`, value: (row) => row.storage },
];

function AlignBlock() {
  const table = useTable({ rows: MEMBERS_5, columns: ALIGN_COLUMNS, getRowId: (row) => row.id });

  return (
    <ExampleBlock
      title="align — for quantities, not for text"
      description='Two values: "start" (default) and "end". There is no "center" — the type rejects it. "end" also switches on tabular-nums, so the digits line up column-wise; that is the whole reason it exists, and why aligning a text column to the end is wrong even when it looks tidy.'
      code={`const columns = [
  { key: "name", header: "Name", width: "grow" },
  { key: "plan", header: "Plan" },                  // start — the default

  {/* end ⇒ right-aligned AND tabular-nums, so the digits stack */}
  { key: "seats", header: "Seats", align: "end" },
  { key: "storage", header: "Storage", align: "end",
    cell: (r) => \`\${r.storage.toFixed(2)} GB\`, value: (r) => r.storage },
];

<Table table={table} size="sm" />`}
    >
      <div className="w-full">
        <Table table={table} size="sm" />
      </div>
    </ExampleBlock>
  );
}

/* ── A4 · width ──────────────────────────────────────────────────────────── */

type Stage = "full" | "720" | "480";
type WidthKey = "name" | "email" | "plan" | "seats";

const STAGE_OPTIONS = [
  { value: "full", label: "full width" },
  { value: "720", label: "720px" },
  { value: "480", label: "480px" },
] as const satisfies ReadonlyArray<{ value: Stage; label: string }>;

/* Layout-only classes, so the wrapper stays a bounds affordance and never a second card surface. */
const STAGE_CLASS: Record<Stage, string> = {
  full: "w-full",
  "720": "w-full max-w-[720px]",
  "480": "w-full max-w-[480px]",
};

const WIDTH_HEADERS: Record<WidthKey, string> = { name: "Name", email: "Email", plan: "Plan", seats: "Seats" };

interface WidthCase {
  key: string;
  label: string;
  detail: string;
  columns: TableColumns<Member, WidthKey>;
  /** The const name + comment this case takes in the shown snippet, which is generated from it. */
  varName: string;
  codeComment: string;
  /** Declared numbers, keyed by column, when the case is about the scale factor they render at. */
  factorOf?: Partial<Record<WidthKey, number>>;
  /** A counter-example rather than a recipe — rendered muted, and flagged in the snippet. */
  counter?: boolean;
}

/* The four regimes render TOGETHER, one table each, because the difference between them is the
 * whole story and a select shows one at a time. The px under each table are MEASURED from its own
 * `<th>`s, never written down: prose numbers are viewport-dependent and this demo's had already
 * gone stale once. Cases 3 and 4 exist to print the SAME numbers — that is the proof that a
 * growing column makes its siblings' declared numbers inert. */
const WIDTH_CASES: readonly WidthCase[] = [
  {
    key: "fit",
    varName: "fit",
    codeComment: '// "fit" — content-sized. Spelled out on name, omitted on the rest: the same thing',
    label: '"fit" — content-sized (the default)',
    detail: "Content decides, so Email — the longest string — wins the most space and Name, the column you actually scan, comes second.",
    columns: [
      { key: "name", header: "Name", width: "fit" },
      { key: "email", header: "Email" },
      { key: "plan", header: "Plan" },
      { key: "seats", header: "Seats", align: "end" },
    ],
  },
  {
    key: "numbers",
    varName: "numbers",
    codeComment: "// numbers — PROPORTIONS, not pixels: with slack, every one inflates by the same factor",
    label: "numbers — 220 · 240 · 120 · 96 on all four",
    detail:
      "Not one of those numbers renders: they are proportions, and every column inflates by the same factor. This is also the only way to give SEVERAL columns a share of the slack.",
    factorOf: { name: 220, email: 240, plan: 120, seats: 96 },
    columns: [
      { key: "name", header: "Name", width: 220 },
      { key: "email", header: "Email", width: 240 },
      { key: "plan", header: "Plan", width: 120 },
      { key: "seats", header: "Seats", align: "end", width: 96 },
    ],
  },
  {
    key: "grow",
    varName: "grow",
    codeComment: '// "grow" — Name parks the slack; the other three fall to their content width',
    label: '"grow" on Name, nothing declared on the rest',
    detail: "Name absorbs every spare pixel; the other three drop to their content width — the same three numbers at any container size.",
    columns: [
      { key: "name", header: "Name", width: "grow" },
      { key: "email", header: "Email" },
      { key: "plan", header: "Plan" },
      { key: "seats", header: "Seats", align: "end" },
    ],
  },
  {
    key: "grow-plus-numbers",
    varName: "growPlusNumbers",
    codeComment:
      '// ✗ counter-example — those three numbers are INERT beside a "grow", so this renders\n//   pixel-identical to `grow` above. Never write it; it is here to be compared.',
    label: '"grow" on Name PLUS 240 · 120 · 96 on the others',
    detail:
      "Identical to the case above, to the pixel — compare the readouts. A growing column makes its siblings' numbers inert, even at numbers wider than their content.",
    counter: true,
    columns: [
      { key: "name", header: "Name", width: "grow" },
      { key: "email", header: "Email", width: 240 },
      { key: "plan", header: "Plan", width: 120 },
      { key: "seats", header: "Seats", align: "end", width: 96 },
    ],
  },
];

/**
 * Measured `<th>` widths for one table, kept live.
 *
 * The observer also fires on HEIGHT changes, and a fresh array identity would re-render on every
 * one of them, so an unchanged read returns the previous array.
 */
function useHeaderWidths(): [React.RefObject<HTMLDivElement | null>, readonly number[]] {
  const ref = React.useRef<HTMLDivElement>(null);
  const [widths, setWidths] = React.useState<readonly number[]>([]);

  React.useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const read = () => {
      const next = Array.from(host.querySelectorAll(":scope thead th"), (th) => Math.round(th.getBoundingClientRect().width));
      setWidths((prev) => (prev.length === next.length && prev.every((value, i) => value === next[i]) ? prev : next));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return [ref, widths];
}

function WidthReadout({ widthCase, widths }: { widthCase: WidthCase; widths: readonly number[] }) {
  const keys = widthCase.columns.map((column) => (column as { key: WidthKey }).key);
  if (widths.length !== keys.length) return null;

  const factors = widthCase.factorOf
    ? keys.map((key, i) => {
        const declared = widthCase.factorOf?.[key];
        const rendered = widths[i];
        return declared && rendered ? rendered / declared : null;
      })
    : null;
  const known = factors?.filter((factor): factor is number => factor !== null) ?? [];
  const equal = known.length > 1 && Math.max(...known) - Math.min(...known) < 0.03;

  return (
    <p className="text-xs text-quaternary tabular-nums">
      measured {keys.map((key, i) => `${WIDTH_HEADERS[key]} ${widths[i]}`).join(" · ")}
      {known.length > 0 ? (equal ? ` — every one ×${known[0]?.toFixed(2)}` : ` — ×${known.map((factor) => factor.toFixed(2)).join(" · ×")}`) : null}
    </p>
  );
}

/* One table per case, so each gets its own `useTable()` — a hook cannot be called in a `.map()`. */
function WidthCaseRow({ widthCase, stage }: { widthCase: WidthCase; stage: Stage }) {
  const table = useTable({ rows: MEMBERS_3, columns: widthCase.columns, getRowId: (row) => row.id });
  const [ref, widths] = useHeaderWidths();

  return (
    <div className="flex flex-col gap-2">
      <p className={cn("text-sm font-medium", widthCase.counter ? "text-tertiary" : "text-primary")}>
        {widthCase.counter ? "✗ " : null}
        {widthCase.label}
      </p>
      <p className="text-sm text-tertiary">{widthCase.detail}</p>
      <div ref={ref} className={STAGE_CLASS[stage]}>
        <Table table={table} size="sm" />
      </div>
      <WidthReadout widthCase={widthCase} widths={widths} />
    </div>
  );
}

/* Serialized from the SAME cases the preview renders from, so the two cannot drift. */
function serializeWidthColumns(widthCase: WidthCase) {
  return widthCase.columns
    .map((column) => {
      const c = column as { key: WidthKey; header: string; align?: string; width?: number | "grow" | "fit" };
      const fields = [`key: "${c.key}"`, `header: "${c.header}"`];
      if (c.align) fields.push(`align: "${c.align}"`);
      // One union, so one serializer branch: a number prints bare, a named member prints quoted.
      if (c.width !== undefined) fields.push(`width: ${typeof c.width === "number" ? c.width : `"${c.width}"`}`);
      return `  { ${fields.join(", ")} },`;
    })
    .join("\n");
}

function buildColumnWidthCode(state: { stage: Stage }) {
  // The THREE rows the preview renders, field for field — not a plausible-looking stand-in.
  const rows = `const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia0@example.com", plan: "Free", seats: 1 },
  { id: "2", name: "Phoenix Baker", email: "phoenix1@example.com", plan: "Team", seats: 2 },
  { id: "3", name: "Lana Steiner", email: "lana2@example.com", plan: "Business", seats: 3 },
];`;

  // A blank line + a naming comment per example, so four sibling column sets don't read as a wall.
  const blocks = WIDTH_CASES.map((widthCase) => `${widthCase.codeComment}\nconst ${widthCase.varName} = [\n${serializeWidthColumns(widthCase)}\n];`).join(
    "\n\n"
  );

  return `${rows}

${blocks}

// one useTable() per table — a hook cannot be called inside a .map()
const table = useTable({ rows, getRowId: (r) => r.id, columns: grow });

{/* the container is the caller's — <Table> itself is always w-full */}
<div className="${STAGE_CLASS[state.stage]}">
  <Table table={table} size="sm" />
</div>`;
}

function WidthBlock() {
  const [stage, setStage] = React.useState<Stage>("full");

  return (
    <TableStory
      title="width — fit, a number, or one column that grows"
      description={
        <>
          One union: <C>{'number | "grow" | "fit"'}</C>. The <C>{"<table>"}</C> is always <C>w-full</C> and <C>table-layout</C> is never set, so{" "}
          <strong>a number is a proportion, not a pixel</strong> — the px under each table are measured from its own header cells, so shrink the container and
          watch which ones move.
        </>
      }
      preview={
        <div className="flex flex-col gap-8">
          {WIDTH_CASES.map((widthCase) => (
            <WidthCaseRow key={widthCase.key} widthCase={widthCase} stage={stage} />
          ))}
        </div>
      }
      controls={
        <>
          <ControlSelect label="Container" value={stage} options={STAGE_OPTIONS} onChange={setStage} />
          <Note className="col-span-full sm:col-span-3">
            Three alternatives, so ONE union: as <C>width</C> + a <C>grow</C> boolean you could spell the contradiction, and the loser was silent — an inline{" "}
            <C>style.width</C> beats the <C>w-full</C> class, so the growth just vanished.
          </Note>
        </>
      }
      footer={<CodeBlock code={buildColumnWidthCode({ stage })} />}
    />
  );
}

/* ── A5 · pin ────────────────────────────────────────────────────────────── */

type PinKey = "name" | "email" | "phone" | "plan" | "seats" | "storage" | "renews";

function PinBlock() {
  const [pinned, setPinned] = React.useState(true);

  const columns = React.useMemo<TableColumns<Member, PinKey>>(
    () => [
      { key: "name", header: "Name", width: 200, pin: pinned ? "start" : undefined },
      { key: "email", header: "Email", width: 240 },
      { key: "phone", header: "Phone", width: 180 },
      { key: "plan", header: "Plan", width: 120 },
      { key: "seats", header: "Seats", align: "end", width: 96 },
      { key: "storage", header: "Storage", align: "end", width: 130, cell: (row) => `${row.storage.toFixed(2)} GB`, value: (row) => row.storage },
      { key: "renews", header: "Renews", width: 140, pin: pinned ? "end" : undefined },
    ],
    [pinned]
  );

  const table = useTable({ rows: MEMBERS_5, columns, getRowId: (row) => row.id });

  return (
    <TableStory
      title="pin — freeze a column against an edge"
      description={
        <>
          Scroll the table sideways. A pinned column needs a <strong>numeric</strong> width — <C>sticky</C> cannot resolve an <C>auto</C> width into an offset,
          so <C>{'"grow"'}</C>, <C>{'"fit"'}</C> and an omitted width all dev-warn there. Only a contiguous run at each edge pins.
        </>
      }
      stageClassName="max-w-[760px]"
      preview={<Table table={table} size="sm" />}
      controls={
        <>
          <ControlToggle label="Pinned" checked={pinned} onChange={setPinned} />
          <Note className="col-span-full sm:col-span-3">
            The edge shadow appears <strong>only while the scroller is actually clipping</strong> — widen the window until everything fits and it goes away by
            itself.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const columns = [
  {/* pinned ⇒ a NUMBER. "grow"/"fit"/omitted all warn — sticky needs a resolvable offset */}
  { key: "name", header: "Name", width: 200${pinned ? ', pin: "start"' : ""} },

  { key: "email", header: "Email", width: 240 },
  { key: "phone", header: "Phone", width: 180 },
  { key: "plan", header: "Plan", width: 120 },
  { key: "seats", header: "Seats", align: "end", width: 96 },
  { key: "storage", header: "Storage", align: "end", width: 130,
    cell: (r) => \`\${r.storage.toFixed(2)} GB\`, value: (r) => r.storage },

  { key: "renews", header: "Renews", width: 140${pinned ? ', pin: "end"' : ""} },
];

const table = useTable({ rows, columns, getRowId: (r) => r.id });

{/* the scroller is <Table>'s own — the container just decides when it clips */}
<div className="max-w-[760px]">
  <Table table={table} size="sm" />
</div>`}
        />
      }
    />
  );
}

/* ── A6 · overflow ───────────────────────────────────────────────────────── */

const OVERFLOW_MODES = ["truncate", "wrap", "visible"] as const;
type OverflowChoice = (typeof OVERFLOW_MODES)[number];

const OVERFLOW_NOTE: Record<OverflowChoice, React.ReactNode> = {
  truncate: (
    <>The default. One line, clipped with an ellipsis — the row height stays fixed no matter what the data does, which is what keeps a long table scannable.</>
  ),
  wrap: <>The cell grows taller instead of clipping. Row heights stop being uniform, so use it where the content is the point (a note, an address).</>,
  visible: (
    <>
      No wrapper span at all — the content is rendered bare. This is what an in-cell editor, popover or validation message needs: <C>truncate</C> would clip the
      thing that popped out of the cell, and there is nothing to hover for the rest of it.
    </>
  ),
};

/** The comment the generated snippet carries for each mode — one table, so no nested ternary. */
const OVERFLOW_CODE_COMMENT: Record<OverflowChoice, string> = {
  truncate: "the default — one clipped line, so row heights stay uniform",
  wrap: "the row grows taller instead of clipping",
  visible: "no wrapper span — an in-cell editor/popover can escape the cell",
};

function OverflowBlock() {
  const [mode, setMode] = React.useState<OverflowChoice>("truncate");

  const columns = React.useMemo<TableColumns<Member, "name" | "summary" | "seats">>(
    () => [
      { key: "name", header: "Name", width: 160 },
      {
        key: "summary",
        header: "Summary",
        width: 260,
        overflow: mode,
        cell: (row) => `${row.plan} plan · ${row.email} · renews ${row.renews}`,
        value: (row) => row.email,
      },
      { key: "seats", header: "Seats", align: "end", width: 90 },
    ],
    [mode]
  );

  const table = useTable({ rows: MEMBERS_3, columns, getRowId: (row) => row.id });

  return (
    <TableStory
      title="overflow — what a cell does when the content is too wide"
      description={
        <>
          One union per column: <C>truncate</C> · <C>wrap</C> · <C>visible</C>. Never a pair of booleans — only one can win, and a boolean pair could spell the
          contradiction.
        </>
      }
      stageClassName="max-w-[620px]"
      preview={<Table table={table} size="sm" />}
      controls={
        <>
          <ControlSelect label="Overflow" value={mode} options={OVERFLOW_MODES} onChange={setMode} />
          <Note className="col-span-full sm:col-span-3">{OVERFLOW_NOTE[mode]}</Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const columns = [
  { key: "name", header: "Name", width: 160 },

  {/* ${OVERFLOW_CODE_COMMENT[mode]} */}
  {
    key: "summary",
    header: "Summary",
    width: 260,
    overflow: "${mode}",
    cell: (r) => \`\${r.plan} plan · \${r.email} · renews \${r.renews}\`,
    value: (r) => r.email,
  },

  { key: "seats", header: "Seats", align: "end", width: 90 },
];

<Table table={table} size="sm" />`}
        />
      }
    />
  );
}

/* ── A7 · banded headers ─────────────────────────────────────────────────── */

const BANDED_COLUMNS: TableColumns<Member, "name" | "email" | "phone" | "seats" | "storage" | "plan"> = [
  { key: "name", header: "Name", width: "grow" },
  {
    header: "Contact",
    columns: [
      { key: "email", header: "Email", width: 220 },
      { key: "phone", header: "Phone", width: 160 },
    ],
  },
  {
    header: "Usage",
    columns: [
      { key: "seats", header: "Seats", align: "end", width: 90 },
      { key: "storage", header: "Storage", align: "end", width: 120, cell: (row) => `${row.storage.toFixed(2)} GB`, value: (row) => row.storage },
    ],
  },
  { key: "plan", header: "Plan", width: 110 },
];

function BandedBlock() {
  const table = useTable({ rows: MEMBERS_5, columns: BANDED_COLUMNS, getRowId: (row) => row.id });

  return (
    <ExampleBlock
      title="Banded headers — one level, and it is data"
      description="A group is { header, columns } in the same array. Exactly one level: a group inside a group is a type error, because arbitrarily deep bands are a pivot table wearing this one's clothes. Unbanded columns rowSpan the two header rows; hide every leaf of a band and the band goes with them."
      code={`const columns = [
  { key: "name", header: "Name", width: "grow" },

  {/* a band is data in the SAME array — not a render path */}
  { header: "Contact", columns: [
    { key: "email", header: "Email", width: 220 },
    { key: "phone", header: "Phone", width: 160 },
  ]},

  { header: "Usage", columns: [
    { key: "seats", header: "Seats", align: "end", width: 90 },
    { key: "storage", header: "Storage", align: "end", width: 120,
      cell: (r) => \`\${r.storage.toFixed(2)} GB\`, value: (r) => r.storage },
  ]},

  { key: "plan", header: "Plan", width: 110 },
];

{/* a pinned column lives OUTSIDE a band — a partly-pinned band scrolls away from its own leaves */}
<Table table={table} size="sm" />`}
    >
      <div className="w-full">
        <Table table={table} size="sm" />
      </div>
    </ExampleBlock>
  );
}

/* ══════════════════════════════════════════════ B · TOOLBAR, FILTERS, HEADER */

/**
 * `TableToolbar` is three keys — `search`, `columnVisibility`, `actions` — and NOT the filter API.
 * The blocks below take that apart in the order the question actually arrives: what the band IS
 * (B1), the one control it owns outright (B2), the controls the COLUMNS put in it (B3–B4), the one
 * free slot (B5), and what is left when you refuse the band altogether (B6).
 */

/* ── B1 · the band itself ────────────────────────────────────────────────── */

/** The five spine columns with every `filter` stripped. A module-level twin rather than a mapped
 *  copy: `flattenColumns` memoizes on identity, and B1 swaps between the two on a toggle. */
const PLAIN_COLUMNS: TableColumns<Member, MemberKey> = [
  { key: "name", header: "Name", sortable: true, width: "grow", cell: (row) => <MemberIdentity row={row} />, value: (row) => row.name },
  { key: "status", header: "Status", sortable: true, cell: (row) => <StatusBadge status={row.status} />, value: (row) => row.status },
  { key: "role", header: "Role", sortable: true },
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", sortable: true, align: "end" },
];

function ToolbarBandBlock() {
  const [band, setBand] = React.useState(true);
  const [search, setSearch] = React.useState(true);
  const [columnVisibility, setColumnVisibility] = React.useState(true);
  const [actions, setActions] = React.useState(false);
  const [filters, setFilters] = React.useState(true);

  const table = useTable({ rows: MEMBERS_8, columns: filters ? MEMBER_COLUMNS : PLAIN_COLUMNS, getRowId: (row) => row.id });

  const toolbar = band
    ? {
        ...(search && { search: true as const }),
        ...(columnVisibility && { columnVisibility: true as const }),
        ...(actions && {
          actions: (
            <Button size="sm" variant="secondary" leading={<DownloadIcon />}>
              Export
            </Button>
          ),
        }),
      }
    : undefined;

  const declaredFilters = filters ? MEMBER_COLUMNS.filter((column) => "filter" in column && column.filter).length : 0;
  const shownFilters = band ? declaredFilters : 0;

  const toolbarKeys = [
    search ? " search: true" : "",
    columnVisibility ? " columnVisibility: true" : "",
    actions ? ' actions: <Button variant="secondary" leading={<DownloadIcon />}>Export</Button>' : "",
  ].filter(Boolean);

  // Spelled `{{}}` rather than `{{ }}` when every key is off — that empty literal is the thing the
  // note names, so the snippet has to show exactly it.
  const toolbarCode = band
    ? toolbarKeys.length > 0
      ? `  toolbar={{${toolbarKeys.join(",")} }}`
      : `  toolbar={{}}   {/* the band, with only what the columns put in it */}`
    : `  {/* no \`toolbar\` prop ⇒ no band at all — not even the declared filter controls */}`;

  return (
    <TableStory
      title="toolbar — a band with three switches, not the filter API"
      description={
        <>
          The whole type is <C>{"{ search?, columnVisibility?, actions? }"}</C>. Two switches and a node slot. It owns no state of its own — every control it
          draws reads and writes the same <C>useTable</C> instance. And it is a switch for the BAND: filters live on the columns, but with no <C>toolbar</C>{" "}
          prop there is nowhere to put them.
        </>
      }
      preview={<Table table={table} size="sm" toolbar={toolbar} />}
      controls={
        <>
          <ControlToggle label="Toolbar prop" checked={band} onChange={setBand} />
          <ControlToggle label="Search" checked={search} onChange={setSearch} />
          <ControlToggle label="Column visibility" checked={columnVisibility} onChange={setColumnVisibility} />
          <ControlToggle label="Actions" checked={actions} onChange={setActions} />
          <ControlToggle label="Filter on columns" checked={filters} onChange={setFilters} />
          <Readout label="Declared filters" value={String(declaredFilters)} />
          <Readout label="Controls shown" value={String(shownFilters)} />
          <Note className="col-span-full">
            Turn <strong>filter on columns</strong> on and <strong>toolbar prop</strong> off: three declared filters, zero controls. Turn every key off but keep
            the prop — <C>{"toolbar={{}}"}</C> is legal and means &ldquo;the band, with only what the columns put in it&rdquo;. There is no{" "}
            <C>toolbar.filters</C>, because a toolbar cannot know a column exists.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const columns = [
  { key: "name", header: "Name", width: "grow" },
${
  filters
    ? `  { key: "status", header: "Status", filter: { kind: "facet", label: "Status" } },
  { key: "role", header: "Role", filter: { kind: "facet", label: "Role" } },
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", align: "end", filter: { kind: "number", label: "Seats" } },`
    : `  { key: "status", header: "Status" },
  { key: "role", header: "Role" },
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", align: "end" },`
}
];

const table = useTable({ rows, columns, getRowId: (r) => r.id });

<Table
  table={table}
  size="sm"
${toolbarCode}
/>`}
        />
      }
    />
  );
}

/* ── B2 · toolbar.search ─────────────────────────────────────────────────── */

function SearchBlock() {
  const [placeholder, setPlaceholder] = React.useState("Search members");

  const table = useTable({ rows: MEMBERS_10, columns: MEMBER_COLUMNS, getRowId: (row) => row.id });

  return (
    <TableStory
      title="toolbar.search — one box over every column"
      description={
        <>
          Search reads each column&apos;s <C>value</C> (or <C>row[key]</C>), never the rendered node — so a column of <C>{"<Badge>"}</C>s is still searchable by
          the string behind it. It is engine state: read it as <C>table.query</C>, drive it with <C>table.setQuery</C>.
        </>
      }
      preview={<Table table={table} size="sm" toolbar={{ search: { placeholder } }} />}
      controls={
        <>
          <ControlTextInput label="Placeholder" value={placeholder} onChange={setPlaceholder} />
          <Readout label="table.query" value={table.query || "(empty)"} />
          <Readout label="Rows matched" value={`${table.totalRows} of ${MEMBERS_10.length}`} />
          <Button size="sm" variant="secondary" className="self-end" onClick={() => table.setQuery("admin")}>
            setQuery(&quot;admin&quot;)
          </Button>
        </>
      }
      footer={
        <CodeBlock
          code={`const table = useTable({ rows, columns, getRowId: (r) => r.id });

<Table table={table} size="sm" toolbar={{ search: { placeholder: "${placeholder}" } }} />

{/* \`search: true\` is the same thing with the default placeholder */}
{/* and the state is yours to read and drive: */}
table.query;              // "${table.query}"
table.setQuery("admin");
table.totalRows;          // rows after search + filters, before paging`}
        />
      }
    />
  );
}

/* ── B3 · column filters, all four kinds ─────────────────────────────────── */

const FILTER_COLUMNS: TableColumns<Member, "name" | "status" | "email" | "seats" | "lastActive"> = [
  { key: "name", header: "Name", width: "grow", cell: (row) => <MemberIdentity row={row} />, value: (row) => row.name },
  {
    key: "status",
    header: "Status",
    filter: { kind: "facet", label: "Status" },
    cell: (row) => <StatusBadge status={row.status} />,
    value: (row) => row.status,
  },
  { key: "email", header: "Email", filter: { kind: "text", label: "Email" } },
  { key: "seats", header: "Seats", align: "end", filter: { kind: "number", label: "Seats" } },
  { key: "lastActive", header: "Last active", filter: { kind: "dateRange", label: "Last active" } },
];

function FiltersBlock() {
  const table = useTable({ rows: MEMBERS, columns: FILTER_COLUMNS, getRowId: (row) => row.id, paginate: { defaultPageSize: 5 } });

  // The claim in the description, made checkable: narrow with Seats or Email and these move, because
  // they are counted against the OTHER filters rather than restating what is already on screen.
  const statusCounts = table.facetCounts("status");

  return (
    <ExampleBlock
      title="filter — the four kinds, declared on the column"
      description="Filters are not a toolbar prop: a column says how it is filterable and the toolbar grows the control. Every active filter also becomes a removable chip in the band under the toolbar, with Clear all. Facet options AND their counts are derived from the live rows — and the counts reflect the OTHER active filters, so they tell you what would happen if you picked one."
      code={`const columns = [
  { key: "name", header: "Name", width: "grow" },

  {/* facet — a multi-select over the distinct values, with derived counts */}
  { key: "status", header: "Status", filter: { kind: "facet", label: "Status" } },

  {/* text — contains */}
  { key: "email", header: "Email", filter: { kind: "text", label: "Email" } },

  {/* number — a min/max pair */}
  { key: "seats", header: "Seats", align: "end", filter: { kind: "number", label: "Seats" } },

  {/* dateRange — inclusive on both ends, compared as ISO days */}
  { key: "lastActive", header: "Last active", filter: { kind: "dateRange", label: "Last active" } },
];

const table = useTable({ rows, columns, getRowId: (r) => r.id, paginate: { defaultPageSize: 5 } });

{/* the toolbar hosts the controls; the COLUMNS decide which ones exist */}
<Table table={table} size="sm" toolbar={{ search: true }} pagination pageSizeOptions={[5, 10, 25]} />

{/* and every filter is readable and settable from the instance */}
table.activeFilters;                                             // one entry per chip
table.setFilter("status", { kind: "facet", values: ["active"] });
table.facetCounts("status");                                     // Map<value, count>
table.clearFilters();`}
    >
      <div className="flex w-full flex-col gap-3">
        <Table table={table} size="sm" toolbar={{ search: true }} pagination pageSizeOptions={[5, 10, 25]} />
        <div className="flex flex-wrap gap-3 text-sm">
          <Readout label="Active filters" value={String(table.activeFilters.length)} />
          <Readout label="Rows after filter" value={`${table.totalRows} of ${MEMBERS.length}`} />
          <Readout label="Page" value={`${table.page} of ${table.pageCount}`} />
          <Readout
            label='facetCounts("status")'
            value={["active", "invited", "archived"].map((status) => `${status} ${statusCounts.get(status) ?? 0}`).join(" · ")}
          />
        </div>
        <Note>
          Type an <C>@</C> fragment into <strong>Email</strong>, or set <strong>Seats</strong> to 5–9: the status counts move even though the Status filter has
          not been touched. That is what makes them a preview of the next click rather than a summary of the last one.
        </Note>
      </div>
    </ExampleBlock>
  );
}

/* ── B4 · the chip band ──────────────────────────────────────────────────── */

function FilterChipsBlock() {
  const table = useTable({ rows: MEMBERS, columns: FILTER_COLUMNS, getRowId: (row) => row.id, paginate: { defaultPageSize: 5 } });

  return (
    <TableStory
      title="activeFilters — one chip per filter, and the ✕ is just setFilter(key, null)"
      description={
        <>
          Every active filter becomes a removable chip in a second band under the toolbar, with <strong>Clear all</strong>. The band returns nothing when
          nothing is active, so it vanishes instead of sitting empty. Each chip is one <C>activeFilters</C> entry — <C>{"{ key, label, display, clear }"}</C> —
          which is also how you render your own.
        </>
      }
      preview={<Table table={table} size="sm" toolbar={{ search: true }} pagination pageSizeOptions={[5, 10, 25]} />}
      controls={
        <>
          <Readout label="isFiltered" value={String(table.isFiltered)} />
          <Readout label="Chips" value={String(table.activeFilters.length)} />
          <Readout label="Rows" value={`${table.totalRows} of ${MEMBERS.length}`} />
          <Readout label="Page" value={`${table.page} of ${table.pageCount}`} />
          <div className="col-span-full flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => table.setFilter("status", { kind: "facet", values: ["active", "invited"] })}>
              facet
            </Button>
            <Button size="sm" variant="secondary" onClick={() => table.setFilter("email", { kind: "text", value: "olivia" })}>
              text
            </Button>
            <Button size="sm" variant="secondary" onClick={() => table.setFilter("seats", { kind: "number", min: 5 })}>
              number
            </Button>
            <Button size="sm" variant="secondary" onClick={() => table.setFilter("lastActive", { kind: "dateRange", from: "2026-07-01" })}>
              dateRange
            </Button>
            <Button size="sm" variant="secondary" onClick={() => table.setFilter("status", null)}>
              setFilter(&quot;status&quot;, null)
            </Button>
            <Button size="sm" variant="secondary" onClick={table.clearFilters}>
              clearFilters()
            </Button>
          </div>
          {table.activeFilters.length > 0 ? (
            <div className="col-span-full flex flex-col gap-1 font-mono text-xs text-tertiary">
              {table.activeFilters.map((filter) => (
                <span key={filter.key}>{`{ key: "${filter.key}", label: "${filter.label}", display: "${filter.display}" }`}</span>
              ))}
            </div>
          ) : null}
          <Note className="col-span-full">
            <C>isFiltered</C> is why an empty body can say <em>&ldquo;nothing matched&rdquo;</em> instead of <em>&ldquo;there is no data&rdquo;</em> — two
            different messages for two different situations. Note also what the buttons do NOT need: a <C>setPage(1)</C> beside them. That invariant is the
            hook&apos;s.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`{/* the chips render themselves — this is what they are made of */}
table.activeFilters;   // [{ key, label, display, clear }, …]
table.isFiltered;      // true while a query or any filter narrows the set

{/* set one, clear one, clear everything — the same calls the band makes */}
table.setFilter("status", { kind: "facet", values: ["active", "invited"] });
table.setFilter("email", { kind: "text", value: "olivia" });
table.setFilter("seats", { kind: "number", min: 5 });
table.setFilter("lastActive", { kind: "dateRange", from: "2026-07-01" });
table.setFilter("status", null);   // ← exactly what a chip's ✕ calls
table.clearFilters();

<Table table={table} size="sm" toolbar={{ search: true }} pagination pageSizeOptions={[5, 10, 25]} />`}
        />
      }
    />
  );
}

/* ── B5 · toolbar.actions ────────────────────────────────────────────────── */

function ToolbarActionsBlock() {
  const [exportAction, setExportAction] = React.useState(true);
  const [inviteAction, setInviteAction] = React.useState(true);

  const table = useTable({ rows: MEMBERS_5, columns: PLAIN_COLUMNS, getRowId: (row) => row.id });

  const actions =
    exportAction || inviteAction ? (
      <>
        {exportAction ? (
          <Button size="sm" variant="secondary" leading={<DownloadIcon />}>
            Export
          </Button>
        ) : null}
        {inviteAction ? (
          <Button size="sm" leading={<PlusIcon />}>
            Invite
          </Button>
        ) : null}
      </>
    ) : undefined;

  return (
    <TableStory
      title="toolbar.actions — the one unbounded key"
      description={
        <>
          A node, pinned to the trailing edge after the Columns menu. It is deliberately the only key that is not a switch: &ldquo;Export&rdquo;,
          &ldquo;Invite&rdquo;, &ldquo;Sync now&rdquo; are not a set anyone can enumerate. Anything that DOES have table semantics is a bounded prop instead —
          which is why there are three action slots, not one.
        </>
      }
      preview={<Table table={table} size="sm" title="Team members" toolbar={{ search: true, columnVisibility: true, actions }} />}
      controls={
        <>
          <ControlToggle label="Export" checked={exportAction} onChange={setExportAction} />
          <ControlToggle label="Invite" checked={inviteAction} onChange={setInviteAction} />
          <Note className="col-span-full">
            The three, and how to pick: <C>headerActions</C> is about the TABLE (it lives in the card header and never moves) · <C>toolbar.actions</C> is about
            the current VIEW (it sits with search and the filters, and disappears under a selection) · <C>bulkActions</C> is about the SELECTION (it replaces
            the whole band the moment a row is ticked). Put &ldquo;Invite a member&rdquo; in the first two; put &ldquo;Delete 4 members&rdquo; only in the
            third.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`<Table
  table={table}
  size="sm"
  title="Team members"
  toolbar={{
    search: true,
    columnVisibility: true,${
      actions
        ? `
    actions: (
      <>${
        exportAction
          ? `
        <Button size="sm" variant="secondary" leading={<DownloadIcon />}>Export</Button>`
          : ""
      }${
        inviteAction
          ? `
        <Button size="sm" leading={<PlusIcon />}>Invite</Button>`
          : ""
      }
      </>
    ),`
        : ""
    }
  }}
/>`}
        />
      }
    />
  );
}

/* ── B6 · bring your own toolbar ─────────────────────────────────────────── */

const STATUS_FACETS = ["active", "invited", "archived"] as const;

function CustomToolbarBlock() {
  // The search string lives HERE, not in the engine: `query` + `onQueryChange` is the controlled
  // channel, so this state is the one the table reads. The invariants still belong to `useTable` —
  // typing still resets the page and clears the selection (a page turn, notably, does neither).
  const [query, setQuery] = React.useState("");
  const [showBand, setShowBand] = React.useState(false);

  const table = useTable({
    rows: MEMBERS,
    columns: MEMBER_COLUMNS,
    getRowId: (row) => row.id,
    paginate: { defaultPageSize: 5 },
    query,
    onQueryChange: setQuery,
  });

  const current: FilterValue | undefined = table.filters.status;
  const picked = current?.kind === "facet" ? current.values : [];
  const counts = table.facetCounts("status");

  const toggleStatus = (value: string) => {
    const next = picked.includes(value) ? picked.filter((v) => v !== value) : [...picked, value];
    table.setFilter("status", next.length > 0 ? { kind: "facet", values: next } : null);
  };

  return (
    <TableStory
      title="No band at all — your own input, the same engine"
      description={
        <>
          Drop the <C>toolbar</C> prop and the band is gone; nothing else changes, because it was never where the state lived. Here the search box is a plain{" "}
          <C>{"<Input>"}</C> above the table wired to <C>query</C>/<C>onQueryChange</C>, and the status facet is a row of buttons calling <C>setFilter</C> with
          counts from <C>facetCounts</C>. What you cannot have is a SECOND owner — there is one instance, and both toolbars would be views of it.
        </>
      }
      preview={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              size="sm"
              type="text"
              leading={<SearchIcon />}
              placeholder="Search everything"
              aria-label="Search members"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full sm:w-64"
            />
            {STATUS_FACETS.map((status) => (
              <Button
                key={status}
                size="sm"
                variant={picked.includes(status) ? "primary" : "secondary"}
                aria-pressed={picked.includes(status)}
                onClick={() => toggleStatus(status)}
              >
                {status} · {counts.get(status) ?? 0}
              </Button>
            ))}
            {table.isFiltered ? (
              <Button size="sm" variant="link" onClick={table.clearFilters}>
                Clear all
              </Button>
            ) : null}
          </div>
          <Table table={table} size="sm" toolbar={showBand ? { search: true } : undefined} pagination pageSizeOptions={[5, 10, 25]} />
        </div>
      }
      controls={
        <>
          <ControlToggle label="Also render the band" checked={showBand} onChange={setShowBand} />
          <Readout label="query (your state)" value={query || "(empty)"} />
          <Readout label="Status picked" value={picked.length > 0 ? picked.join(", ") : "none"} />
          <Readout label="Rows" value={`${table.totalRows} of ${MEMBERS.length}`} />
          <Note className="col-span-full">
            Turn the band on and type in either box: they stay in lockstep, because both are rendering <C>table.query</C>. That is the point — and the reason
            the answer to &ldquo;can I customise the toolbar?&rdquo; is &ldquo;you can replace it&rdquo;, never &ldquo;you can add a second one&rdquo;.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`{/* the search string is YOURS; the invariants stay the hook's */}
const [query, setQuery] = React.useState("");

const table = useTable({
  rows,
  columns,                       // \`status\` still declares filter: { kind: "facet" }
  getRowId: (r) => r.id,
  paginate: { defaultPageSize: 5 },
  query,
  onQueryChange: setQuery,
});

const current = table.filters.status;
const picked = current?.kind === "facet" ? current.values : [];
const counts = table.facetCounts("status");

const toggleStatus = (value) => {
  const next = picked.includes(value) ? picked.filter((v) => v !== value) : [...picked, value];
  table.setFilter("status", next.length > 0 ? { kind: "facet", values: next } : null);
};

<Input
  size="sm"
  leading={<SearchIcon />}
  placeholder="Search everything"
  aria-label="Search members"
  value={query}
  onChange={(e) => setQuery(e.target.value)}
  className="w-full sm:w-64"
/>

{["active", "invited", "archived"].map((status) => (
  <Button
    key={status}
    size="sm"
    variant={picked.includes(status) ? "primary" : "secondary"}
    aria-pressed={picked.includes(status)}
    onClick={() => toggleStatus(status)}
  >
    {status} · {counts.get(status) ?? 0}
  </Button>
))}

{/* no \`toolbar\` prop — the band is not where the state lives */}
<Table table={table} size="sm" pagination pageSizeOptions={[5, 10, 25]} />`}
        />
      }
    />
  );
}

/* ── B7 · column visibility ──────────────────────────────────────────────── */

const VISIBILITY_COLUMNS: TableColumns<Member, "name" | "email" | "phone" | "plan" | "seats"> = [
  // `hideable: false` keeps it out of the menu entirely — the column a table is unreadable without.
  { key: "name", header: "Name", width: "grow", hideable: false },
  { key: "email", header: "Email" },
  { key: "phone", header: "Phone", defaultHidden: true },
  { key: "plan", header: "Plan" },
  { key: "seats", header: "Seats", align: "end" },
];

function VisibilityBlock() {
  const table = useTable({ rows: MEMBERS_5, columns: VISIBILITY_COLUMNS, getRowId: (row) => row.id });

  const hidden = Object.entries(table.columnVisibility)
    .filter(([, visible]) => !visible)
    .map(([key]) => key);

  return (
    <ExampleBlock
      title="Column visibility — defaultHidden and hideable"
      description="toolbar.columnVisibility adds the Columns menu. A column can start hidden (defaultHidden) and still be revealable, or stay out of the menu altogether (hideable: false) when the table is unreadable without it. defaultHidden seeds the state once at mount — changing columns later will not re-seed it."
      code={`const columns = [
  {/* out of the menu entirely — you cannot hide the column that identifies the row */}
  { key: "name", header: "Name", width: "grow", hideable: false },

  { key: "email", header: "Email" },

  {/* starts hidden, still revealable from the Columns menu */}
  { key: "phone", header: "Phone", defaultHidden: true },

  { key: "plan", header: "Plan" },
  { key: "seats", header: "Seats", align: "end" },
];

<Table table={table} size="sm" toolbar={{ columnVisibility: true }} />

{/* or drive it yourself — same state, no second owner */}
table.toggleColumn("plan");
table.setColumnVisible("phone", true);`}
    >
      <div className="flex w-full flex-col gap-3">
        <Table table={table} size="sm" toolbar={{ columnVisibility: true }} />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Readout label="Hidden" value={hidden.length > 0 ? hidden.join(", ") : "none"} />
          <Button size="sm" variant="secondary" onClick={() => table.toggleColumn("plan")}>
            toggleColumn(&quot;plan&quot;)
          </Button>
          <Button size="sm" variant="secondary" onClick={() => table.setColumnVisible("phone", true)}>
            setColumnVisible(&quot;phone&quot;, true)
          </Button>
        </div>
      </div>
    </ExampleBlock>
  );
}

/* ── B8 · the card header ────────────────────────────────────────────────── */

function HeaderBlock() {
  const [title, setTitle] = React.useState(true);
  const [badge, setBadge] = React.useState(true);
  const [description, setDescription] = React.useState(true);
  const [actions, setActions] = React.useState(true);

  const table = useTable({ rows: MEMBERS_5, columns: MEMBER_COLUMNS, getRowId: (row) => row.id });

  return (
    <TableStory
      title="The card header — title, badge, description, headerActions"
      description={
        <>
          Four view props, all nodes. <C>badge</C> wraps a bare string or number in a <C>{"<Badge>"}</C> for you. <C>caption</C> is separate and always on when
          you set it: a visually hidden <C>{"<caption>"}</C> for screen readers, which is what a table with a visual title still owes when that title is not
          part of the table element.
        </>
      }
      preview={
        <Table
          table={table}
          size="sm"
          caption="Team members"
          title={title ? "Team members" : undefined}
          badge={badge ? MEMBERS_5.length : undefined}
          description={description ? "Manage who has access to this workspace." : undefined}
          headerActions={
            actions ? (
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
        />
      }
      controls={
        <>
          <ControlToggle label="Title" checked={title} onChange={setTitle} />
          <ControlToggle label="Badge" checked={badge} onChange={setBadge} />
          <ControlToggle label="Description" checked={description} onChange={setDescription} />
          <ControlToggle label="Header actions" checked={actions} onChange={setActions} />
        </>
      }
      footer={
        <CodeBlock
          code={`<Table
  table={table}
  size="sm"

  {/* always on: a visually hidden <caption> for screen readers */}
  caption="Team members"
${[
  title ? '  title="Team members"' : null,
  badge ? "  badge={rows.length}" : null,
  description ? '  description="Manage who has access to this workspace."' : null,
  actions
    ? `  headerActions={
    <div className="flex gap-2">
      <Button size="sm" variant="secondary" leading={<DownloadIcon />}>Export</Button>
      <Button size="sm" leading={<PlusIcon />}>Invite</Button>
    </div>
  }`
    : null,
]
  .filter(Boolean)
  .join("\n")}
/>`}
        />
      }
    />
  );
}

/* ═══════════════════════════════════════════════════ C · ROWS & INTERACTION */

/* ── C1 · selection ──────────────────────────────────────────────────────── */

const SELECTION_MODES = ["none", "single", "multiple"] as const;
type SelectionMode = (typeof SELECTION_MODES)[number];

const SELECTION_NOTE: Record<SelectionMode, React.ReactNode> = {
  none: <>No selection column, and every selection mutator on the instance is inert. The default.</>,
  single: (
    <>
      Radios, and deliberately <strong>no select-all</strong> — there is nothing to select all of. The header keeps an <C>sr-only</C> label so the column is
      still announced. <C>toggleRow</C> replaces rather than adds.
    </>
  ),
  multiple: (
    <>
      A checkbox column plus select-all. Select-all means <strong>this page</strong>; when there are more matches than one page, an explicit &ldquo;Select all
      N&rdquo; escalation appears — tick the header box to see it. Then turn the page: the selection <strong>survives</strong>, because a page is a window over
      the same set. Only a filter or a query clears it.
    </>
  ),
};

function SelectionBlock() {
  const [mode, setMode] = React.useState<SelectionMode>("multiple");

  const table = useTable({ rows: MEMBERS, columns: MEMBER_COLUMNS, getRowId: (row) => row.id, selection: mode, paginate: { defaultPageSize: 5 } });

  return (
    <TableStory
      title="selection — none, single, multiple"
      description={
        <>
          A <C>useTable</C> option, not a view prop, because it decides what selecting <em>means</em>: it binds the mutators, so <C>selectAll()</C> under{" "}
          <C>single</C> would otherwise fill a set the UI renders as radios.
        </>
      }
      preview={<Table table={table} size="sm" pagination pageSizeOptions={[5, 10, 25]} />}
      controls={
        <>
          <ControlSelect label="Selection" value={mode} options={SELECTION_MODES} onChange={setMode} />
          <Readout label="selectionState" value={table.selectionState} />
          <Readout label="Selected" value={`${table.selection.size} of ${table.totalRows}`} />
          <Button size="sm" variant="secondary" className="self-end" disabled={table.selection.size === 0} onClick={table.clearSelection}>
            clearSelection()
          </Button>
          <Note className="col-span-full">{SELECTION_NOTE[mode]}</Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  selection: "${mode}",
  paginate: { defaultPageSize: 5 },
});

<Table table={table} size="sm" pagination pageSizeOptions={[5, 10, 25]} />

{/* the instance is the selection — a flat Set of row ids */}
table.selection;        // Set<string>
table.selectionState;   // "none" | "some" | "page" | "all"
table.toggleRow(id);
table.togglePage();     // this page only  ${mode === "multiple" ? "" : '(inert unless selection is "multiple")'}
table.selectAll();      // every filtered row, the escalation (client-side only)
table.clearSelection();

{/* a page turn and a sort KEEP the selection — only a filter or a query clears it,
    so the ids a bulkAction receives can include rows on another page */}
table.setPage(2);`}
        />
      }
    />
  );
}

/* ── C2 · disabledRows ───────────────────────────────────────────────────── */

function DisabledRowsBlock() {
  const table = useTable({
    rows: MEMBERS_8,
    columns: MEMBER_COLUMNS,
    getRowId: (row) => row.id,
    selection: "multiple",
    disabledRows: (row) => row.status === "archived",
  });

  const selectable = MEMBERS_8.filter((row) => row.status !== "archived").length;

  return (
    <ExampleBlock
      title="disabledRows — and select-all agrees with the UI"
      description="A predicate on the hook, so the engine and the view cannot disagree: the row's content fades and stops taking pointer events, AND the id is excluded from both the page set and the all set. Tick the header box — the archived rows stay unticked, and the count matches what you can see."
      code={`const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  selection: "multiple",

  {/* the row box is untouched, so a focus ring does not fade with the content */}
  disabledRows: (r) => r.status === "archived",
});

<Table table={table} size="sm" />`}
    >
      <div className="flex w-full flex-col gap-3">
        <Table table={table} size="sm" />
        <div className="flex flex-wrap gap-3 text-sm">
          <Readout label="Selected" value={String(table.selection.size)} />
          <Readout label="Selectable rows" value={`${selectable} of ${MEMBERS_8.length}`} />
        </div>
      </div>
    </ExampleBlock>
  );
}

/* ── C3 · bulkActions ────────────────────────────────────────────────────── */

function BulkActionsBlock() {
  const [last, setLast] = React.useState("—");

  const table = useTable({ rows: MEMBERS_8, columns: MEMBER_COLUMNS, getRowId: (row) => row.id, selection: "multiple" });

  return (
    <ExampleBlock
      title="bulkActions — the toolbar becomes the bulk bar"
      description="Tick a row: the bulk bar replaces the toolbar IN PLACE — same slot, same border — so nothing below it jumps. The count is announced (aria-live), Escape clears the selection from anywhere inside the table, and an action with confirm snapshots the selected ids before the dialog opens, so a change underneath cannot rewrite what you agreed to."
      code={`const table = useTable({ rows, columns, getRowId: (r) => r.id, selection: "multiple" });

<Table
  table={table}
  size="sm"
  toolbar={{ search: true }}

  {/* replaces the toolbar in place once anything is ticked */}
  bulkActions={[
    { label: "Export", onClick: (ids) => exportRows([...ids]) },
    { label: "Archive", onClick: (ids) => archive([...ids]) },
    { label: "Delete", color: "error", onClick: (ids) => remove([...ids]),
      confirm: { title: "Delete selected members?", description: "This cannot be undone.",
                 confirmLabel: "Delete" } },
  ]}
/>`}
    >
      <div className="flex w-full flex-col gap-3">
        <Table
          table={table}
          size="sm"
          toolbar={{ search: true }}
          bulkActions={[
            { label: "Export", onClick: (ids) => setLast(`Export ${ids.size} row(s)`) },
            { label: "Archive", onClick: (ids) => setLast(`Archive ${ids.size} row(s)`) },
            {
              label: "Delete",
              color: "error",
              onClick: (ids) => setLast(`Delete ${ids.size} row(s)`),
              confirm: { title: "Delete selected members?", description: "This cannot be undone.", confirmLabel: "Delete" },
            },
          ]}
        />
        <div className="flex flex-wrap gap-3 text-sm">
          <Readout label="Last bulk action" value={last} />
        </div>
      </div>
    </ExampleBlock>
  );
}

/* ── C4 · rowActions ─────────────────────────────────────────────────────── */

/** Compositions, not variants: `display` lives on the SLOT, so what varies is what a row is made of
 *  — and a select rather than a checkbox set, because the ORDER of the slots is the composition. */
const ROW_COMPOSITIONS = [
  { value: "mixed", label: "icon · icon · link · menu" },
  { value: "icons", label: "icon × 4" },
  { value: "links", label: "link × 2" },
  { value: "menu", label: "one ⋮ menu" },
] as const;

type RowComposition = (typeof ROW_COMPOSITIONS)[number]["value"];

/** ONE value per composition, rendered by the preview and printed by the snippet — so the shown
 *  source cannot drift from the row above it. */
function compositionSlots(row: Member, composition: RowComposition): readonly RowActionSlot[] {
  // A real anchor, not an onClick that calls the router — so ⌘-click and "copy link address" work.
  // It points at this page, so the demo does not navigate away.
  const href = `/components/table?member=${row.id}`;
  const del = {
    label: "Delete",
    color: "error" as const,
    onClick: () => {},
    confirm: { title: `Delete ${row.name}?`, description: "This cannot be undone.", confirmLabel: "Delete" },
  };

  switch (composition) {
    case "mixed": {
      return [
        { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
        { display: "icon", label: "Move", icon: <FolderDownIcon />, onClick: () => {} },
        { display: "link", label: "Open", icon: <ExternalLinkIcon />, href },
        { display: "menu", items: [{ label: "Duplicate", icon: <CopyIcon />, onClick: () => {} }, { separator: true }, { ...del, icon: <TrashIcon /> }] },
      ];
    }
    case "icons": {
      return [
        { display: "icon", label: "Open", icon: <ExternalLinkIcon />, href },
        { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => {} },
        { display: "icon", label: "Move", icon: <FolderDownIcon />, onClick: () => {} },
        { display: "icon", ...del, icon: <TrashIcon /> },
      ];
    }
    case "links": {
      return [
        { display: "link", label: "Open", href },
        { display: "link", ...del },
      ];
    }
    case "menu": {
      return [
        {
          display: "menu",
          items: [
            { label: "Open", icon: <ExternalLinkIcon />, href },
            { label: "Edit", icon: <PencilIcon />, onClick: () => {} },
            { separator: true },
            { ...del, icon: <TrashIcon /> },
          ],
        },
      ];
    }
  }
}

const COMPOSITION_CODE: Record<RowComposition, string> = {
  mixed: `    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Move", icon: <FolderDownIcon />, onClick: () => move(r) },

    {/* a real <a> — ⌘-click, middle-click and "copy link address" all work */}
    { display: "link", label: "Open", icon: <ExternalLinkIcon />, href: \`/members/\${r.id}\` },

    {/* a menu slot sits in the SAME array; where it goes is yours */}
    { display: "menu", items: [
      { label: "Duplicate", icon: <CopyIcon />, onClick: () => duplicate(r) },
      { separator: true },
      { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                   confirmLabel: "Delete" } },
    ] },`,
  icons: `    { display: "icon", label: "Open", icon: <ExternalLinkIcon />, href: \`/members/\${r.id}\` },
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Move", icon: <FolderDownIcon />, onClick: () => move(r) },

    {/* \`tone\` tints the GLYPH — the ghost box stays a ghost box */}
    { display: "icon", label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
      confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                 confirmLabel: "Delete" } },`,
  links: `    { display: "link", label: "Open", href: \`/members/\${r.id}\` },
    { display: "link", label: "Delete", color: "error", onClick: () => remove(r),
      confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                 confirmLabel: "Delete" } },`,
  menu: `    { display: "menu", items: [
      { label: "Open", icon: <ExternalLinkIcon />, href: \`/members/\${r.id}\` },
      { label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
      { separator: true },
      { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                   confirmLabel: "Delete" } },
    ] },`,
};

function RowActionsBlock() {
  const [composition, setComposition] = React.useState<RowComposition>("mixed");

  const table = useTable({ rows: MEMBERS_5, columns: MEMBER_COLUMNS, getRowId: (row) => row.id });

  return (
    <TableStory
      title="rowActions — one flat array, one display per slot"
      description={
        <>
          <C>rowActions</C> IS the resolver — a function of the row, so an action can name what it operates on — and each slot carries its own <C>display</C>:{" "}
          <C>icon</C>, <C>link</C> or <C>menu</C>. Presentation therefore belongs to the slot rather than the column, which is what lets one row read icon ·
          icon · link · menu. The table injects and right-aligns the trailing cell itself, and a click inside it never reaches <C>rowClick</C>. A <C>confirm</C>{" "}
          routes through ONE shared dialog for the whole table, not one per row — and an <C>href</C> renders a real <C>{"<a>"}</C> whichever slot holds it.
        </>
      }
      preview={<Table table={table} size="sm" rowActions={(row) => compositionSlots(row, composition)} />}
      controls={
        <>
          <ControlSelect label="Row composition" value={composition} options={ROW_COMPOSITIONS} onChange={setComposition} />
          <Note className="col-span-full sm:col-span-2">
            Every slot you write renders. There is <strong>no {"`max`"} and no auto-overflow</strong> — the row is the table&rsquo;s overflow mechanism, and the
            prop that used to cap this defaulted to <strong>3</strong> while its <C>slice()</C> kept the head, so the fourth action — by convention the
            destructive one — silently moved into a ⋮ nobody asked for. To collapse actions, write the ⋮ yourself as a <C>menu</C> slot. <strong>Open</strong>{" "}
            is an <C>href</C> action: ⌘-click it, or right-click → copy link address. A <C>confirm</C> on a link is a <strong>type error</strong> — the browser
            follows the link before any JavaScript gate can run, so the pair is unrepresentable rather than dev-warned.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`<Table
  table={table}
  size="sm"
  rowActions={(r) => [
${COMPOSITION_CODE[composition]}

    {/* ✗ type error — a confirm cannot guard a link: the browser navigates first */}
    // { display: "link", label: "Open", href: "/x", confirm: { title: "Sure?" } },
  ]}
/>`}
        />
      }
    />
  );
}

/* ── C4b · what a row MENU can hold ──────────────────────────────────────── */

/** The rows of the demo menu, as ONE value — the preview renders it and the snippet prints the same
 *  shape, so the two cannot drift. `items` is a function of the row, hence the `Member` parameter. */
function menuItems(row: Member, structured: boolean): readonly RowMenuItem[] {
  const del = {
    label: "Delete",
    icon: <TrashIcon />,
    color: "error" as const,
    onClick: () => {},
    confirm: { title: `Delete ${row.name}?`, description: "This cannot be undone.", confirmLabel: "Delete" },
  };
  const edit = { label: "Edit", icon: <PencilIcon />, onClick: () => {} };
  const duplicate = { label: "Duplicate", icon: <CopyIcon />, onClick: () => {} };

  if (!structured) return [edit, duplicate, del];

  return [
    { group: "Manage", items: [edit, duplicate] },
    { separator: true },
    {
      label: "Move to",
      icon: <FolderDownIcon />,
      items: [
        { label: "Engineering", onClick: () => {} },
        { label: "Design", onClick: () => {} },
        { label: "Archive", icon: <ArchiveIcon />, onClick: () => {} },
      ],
    },
    { type: "checkbox", label: "Pinned to top", defaultChecked: false },
    { separator: true },
    del,
  ];
}

const FLAT_MENU_CODE = `<Table
  table={table}
  size="sm"
  rowActions={(r) => [
    { display: "menu", items: [
      { label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
      { label: "Duplicate", icon: <CopyIcon />, onClick: () => duplicate(r) },

      {/* tone tints the row; confirm gates it through the table's ONE shared dialog */}
      { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                   confirmLabel: "Delete" } },
    ] },
  ]}
/>`;

const STRUCTURED_MENU_CODE = `<Table
  table={table}
  size="sm"
  rowActions={(r) => [
    { display: "menu", items: [
      {/* a titled cluster — the rows that change the record */}
      { group: "Manage", items: [
        { label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
        { label: "Duplicate", icon: <CopyIcon />, onClick: () => duplicate(r) },
      ] },

      {/* a rule, so the destructive row is not one slip from Duplicate */}
      { separator: true },

      {/* a submenu — a label WITH items. Nests to any depth */}
      { label: "Move to", icon: <FolderDownIcon />, items: [
        { label: "Engineering", onClick: () => move(r, "eng") },
        { label: "Design", onClick: () => move(r, "design") },
        { label: "Archive", icon: <ArchiveIcon />, onClick: () => archive(r) },
      ] },

      {/* a toggle row — state, not an action */}
      { type: "checkbox", label: "Pinned to top", defaultChecked: false },

      { separator: true },

      {/* still a row ACTION at any depth: tone tints it, confirm gates it */}
      { label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r),
        confirm: { title: \`Delete \${r.name}?\`, description: "This cannot be undone.",
                   confirmLabel: "Delete" } },
    ] },
  ]}
/>`;

function RowMenuVocabularyBlock() {
  const [structured, setStructured] = React.useState(true);
  const table = useTable({ rows: MEMBERS_5, columns: MEMBER_COLUMNS, getRowId: (row) => row.id });

  return (
    <TableStory
      title="A menu slot — the whole DropdownMenu vocabulary"
      description={
        <>
          A <C>{'display: "menu"'}</C> slot renders through the library's own <C>{"<DropdownMenu>"}</C>, so its items ARE DropdownMenu's items — a{" "}
          <C>{"{ group, items }"}</C> cluster, a <C>{"{ separator: true }"}</C> rule, a <C>{"{ label, items }"}</C> submenu, a <C>checkbox</C> or a <C>radio</C>{" "}
          row — not just a flat list of buttons. An action row keeps everything a row action means at any depth: <C>tone</C> tints it, <C>confirm</C> gates it,{" "}
          <C>href</C> makes it a real link.
        </>
      }
      preview={<Table table={table} size="sm" rowActions={(row) => [{ display: "menu", items: menuItems(row, structured) }]} />}
      controls={
        <>
          <ControlToggle label="Structured (group · separator · submenu)" checked={structured} onChange={setStructured} />
          <Note className="col-span-full sm:col-span-2">
            Open a ⋮ and compare. <strong>Off</strong> is the flat list — three rows, all equally weighted, Delete one slip below Duplicate. <strong>On</strong>{" "}
            is the same three actions plus the structure that separates them. The popup is content-width (<C>w-fit</C>) over a <strong>144px</strong> floor:
            these rows want 123px and 156px, so the flat one sits on the floor and the structured one drives its own width. The floor used to be 192px, which
            padded a row menu by ~70px — it was set for the account menu, which turns out not to use it. Above the floor the rows always drive it: a menu
            carrying shortcuts or a long label grows to them instead of ellipsizing inside room it already had.
          </Note>
        </>
      }
      footer={<CodeBlock code={structured ? STRUCTURED_MENU_CODE : FLAT_MENU_CODE} />}
    />
  );
}

/* ── C5 · rowClick ───────────────────────────────────────────────────────── */

const ROW_CLICK_MODES = ["none", "select", "expand", "handler"] as const;

/** What each member does, and — where it matters — what it deliberately does NOT do. */
const ROW_CLICK_NOTE: Record<(typeof ROW_CLICK_MODES)[number], string> = {
  none: "The default. Only the row's own controls respond — the checkbox, the chevron, the cell button.",
  select:
    "Clicking anywhere on the row toggles its checkbox. The checkbox STAYS: it is what shows which rows are selected, and it is the keyboard path — so the row itself is not made a second tab stop.",
  expand:
    "Clicking anywhere on the row toggles its detail panel, exactly as the chevron does. The chevron stays for the same two reasons — it shows open/closed, and it answers the keyboard.",
  handler:
    "Your own (row) => void. This member has no control of its own to trigger it, so here the ROW takes tabIndex and answers Enter/Space (WCAG 2.1.1) — Tab to a row and press Enter.",
};

function RowClickBlock() {
  const [mode, setMode] = React.useState<(typeof ROW_CLICK_MODES)[number]>("select");
  const [opened, setOpened] = React.useState("—");
  const [renamed, setRenamed] = React.useState("—");
  const [actioned, setActioned] = React.useState("—");

  const columns = React.useMemo<TableColumns<Member, "name" | "plan" | "action">>(
    () => [
      { key: "name", header: "Name", width: "grow", cell: (row) => <MemberIdentity row={row} />, value: (row) => row.name },
      { key: "plan", header: "Plan" },
      {
        key: "action",
        header: "In-cell control",
        align: "end",
        // A control inside a cell stops propagation itself — the row click does not fire behind it.
        cell: (row) => (
          <Button size="sm" variant="secondary" onClick={() => setRenamed(row.name)}>
            Cell button
          </Button>
        ),
        value: () => "",
      },
    ],
    []
  );

  /* Selection AND expansion are both on, so every member of the union has something to drive —
   * a member whose engine feature is missing is inert, and dev-warns. */
  const expansion = React.useCallback(
    (row: Member) => ({
      detail: (
        <p className="text-sm text-tertiary">
          {row.email} · renews {row.renews}
        </p>
      ),
    }),
    []
  );
  const table = useTable({ rows: MEMBERS_5, columns, getRowId: (row) => row.id, selection: "multiple", expansion });

  return (
    <TableStory
      title="rowClick — one union for what a click on the row does"
      description={
        <>
          <C>none</C> · <C>select</C> · <C>expand</C> · your own <C>(row) =&gt; void</C>. ONE prop, because a click has exactly one outcome — an{" "}
          <C>onRowClick</C> beside a <C>selectOnRowClick</C> boolean could spell the contradiction, and a dev-warn is not a guarantee. Controls inside cells
          stop propagation, so the Cell button never fires the row too — <strong>and neither do the row actions</strong>: click ✎ under any member and only the
          action readout moves. Those icon buttons are ghosts — the wash answers the glyph you are on, not the row you crossed.
        </>
      }
      preview={
        <Table
          table={table}
          size="sm"
          rowClick={mode === "handler" ? (row) => setOpened(row.name) : mode}
          rowActions={(row) => [
            { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => setActioned(`Edit ${row.name}`) },
            { display: "icon", label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => setActioned(`Delete ${row.name}`) },
          ]}
        />
      }
      controls={
        <>
          <ControlSelect label="Row click" value={mode} options={ROW_CLICK_MODES} onChange={setMode} />
          <Note className="col-span-full sm:col-span-3">{ROW_CLICK_NOTE[mode]}</Note>
          <div className="col-span-full flex flex-wrap gap-3 text-sm">
            <Readout label="Last row opened" value={opened} />
            <Readout label="Last cell button" value={renamed} />
            <Readout label="Last row action" value={actioned} />
          </div>
        </>
      }
      footer={
        <CodeBlock
          code={`const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,

  // "select" needs a selection, "expand" needs an expansion — a member with neither is inert
  selection: "multiple",
  expansion: (r) => ({ detail: <p>{r.email} · renews {r.renews}</p> }),
});

<Table
  table={table}
  size="sm"
${mode === "handler" ? "  // `open` is your own — a router push, a drawer, a details panel\n  rowClick={(r) => open(r.id)}" : `  rowClick="${mode}"`}

  // the actions cell swallows its own clicks — an ✎ never fires the rowClick behind it
  rowActions={(r) => [
    { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(r) },
    { display: "icon", label: "Delete", icon: <TrashIcon />, color: "error", onClick: () => remove(r) },
  ]}
/>

// a control inside a cell just works — no stopPropagation of your own
const columns = [
  { key: "name", header: "Name", width: "grow" },
  { key: "plan", header: "Plan" },
  { key: "action", header: "In-cell control", align: "end", value: () => "",
    cell: (r) => <Button size="sm" variant="secondary" onClick={() => rename(r)}>Cell button</Button> },
];`}
        />
      }
    />
  );
}

/* ── C6 · expansion → children ───────────────────────────────────────────── */

function TreeBlock() {
  const table = useTable({ rows: DEPTS, columns: DEPT_COLUMNS, getRowId: (d) => d.id, expansion: deptExpansion });

  return (
    <ExampleBlock
      title="expansion → { children } — a tree"
      description="A tree is not a separate feature: there is no children option, no childrenKey and no getSubRows. The resolver returns { children } and the field can be called anything, because the library never looks for it on your row. The chevron sits in the first cell so it indents with its own label, and depth comes from the traversal — never from a level field on your data."
      code={`const depts = [
  { id: "eng", name: "Engineering", head: "Olivia Rhye", headcount: 42, children: [
    { id: "eng-web", name: "Web", head: "Phoenix Baker", headcount: 18 },
  ]},
  { id: "ops", name: "Operations", head: "Candice Wu", headcount: 11 },
];

const table = useTable({
  rows: depts,
  getRowId: (d) => d.id,
  columns: [
    { key: "name", header: "Department", width: "grow" },
    { key: "head", header: "Head" },
    { key: "headcount", header: "People", align: "end" },
  ],

  {/* a branch OR a detail panel — never both; the return type says so */}
  expansion: (d) => (d.children?.length ? { children: d.children } : null),
});

<Table table={table} size="sm" />

{/* expansion is engine state, so it is on the instance too */}
table.expandAll();
table.collapseAll();`}
    >
      <div className="flex w-full flex-col gap-3">
        <Table table={table} size="sm" />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Readout label="Expanded" value={String(table.expanded.size)} />
          <Button size="sm" variant="secondary" onClick={table.expandAll}>
            expandAll()
          </Button>
          <Button size="sm" variant="secondary" onClick={table.collapseAll}>
            collapseAll()
          </Button>
        </div>
      </div>
    </ExampleBlock>
  );
}

/* ── C7 · expansion → detail ─────────────────────────────────────────────── */

/** The panel mounts only while its row is open, so an effect inside it IS the lazy trigger. */
function OrderLinesPanel({ orderId }: { orderId: string }) {
  const [lines, setLines] = React.useState<OrderLine[] | null>(null);

  React.useEffect(() => {
    let live = true;
    setLines(null);
    const timer = setTimeout(() => {
      if (live) setLines(ORDER_LINES[orderId] ?? []);
    }, 700);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [orderId]);

  if (!lines) return <span className="text-sm text-tertiary">Loading lines…</span>;

  return (
    <ul className="flex flex-col gap-1 text-sm">
      {lines.map((line) => (
        <li key={line.sku} className="flex items-center justify-between gap-8">
          <span className="text-primary">
            {line.label} <span className="text-tertiary">({line.sku})</span>
          </span>
          <span className="text-tertiary tabular-nums">
            {line.qty} × ${line.price}
          </span>
        </li>
      ))}
    </ul>
  );
}

function DetailPanelBlock() {
  const [fetches, setFetches] = React.useState(false);

  const table = useTable({
    rows: ORDERS,
    columns: ORDER_COLUMNS,
    getRowId: (o) => o.id,
    expansion: (o) =>
      fetches ? { detail: <OrderLinesPanel orderId={o.id} /> } : { detail: <div className="text-sm text-tertiary">Lines for {o.ref} would render here.</div> },
  });

  return (
    <TableStory
      title="expansion → { detail } — a panel under the row"
      description={
        <>
          The SAME resolver, the other mode. A full-width row underneath, whose <C>colSpan</C> is recomputed from the visible columns — so hiding a column never
          leaves it stale. They are one option because a row expands into <em>either</em> children <em>or</em> a panel: two props could spell the contradiction,
          and the return type makes it unrepresentable instead.
        </>
      }
      preview={<Table table={table} size="sm" />}
      controls={
        <>
          <ControlToggle label="Panel fetches on open" checked={fetches} onChange={setFetches} />
          <Note className="col-span-full sm:col-span-3">
            A detail panel is <strong>mounted only while it is open</strong>, so a plain effect inside it is the lazy trigger — there is no expansion state to
            watch. The mirror-image cost: collapsing unmounts it, so re-opening re-fetches unless the cache lives outside the panel. (A lazy <em>tree</em> is
            the opposite problem — see the scenes below.)
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={
            fetches
              ? `{/* Mounted only while the row is open — so the effect IS the lazy trigger. */}
function OrderLinesPanel({ orderId }) {
  const [lines, setLines] = useState(null);

  useEffect(() => {
    let live = true;
    setLines(null);
    fetchLines(orderId).then((rows) => live && setLines(rows));
    return () => { live = false; };
  }, [orderId]);

  if (!lines) return <span className="text-sm text-tertiary">Loading lines…</span>;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {lines.map((l) => (
        <li key={l.sku} className="flex items-center justify-between gap-8">
          <span>{l.label}</span>
          <span className="tabular-nums text-tertiary">{l.qty} × \${l.price}</span>
        </li>
      ))}
    </ul>
  );
}

const table = useTable({
  rows: orders,
  columns,
  getRowId: (o) => o.id,

  {/* the element is created every render; React only MOUNTS it when the row opens */}
  expansion: (o) => ({ detail: <OrderLinesPanel orderId={o.id} /> }),
});

<Table table={table} size="sm" />`
              : `const orders = [
  { id: "o1", ref: "#3021", customer: "Olivia Rhye", total: 248 },
  { id: "o2", ref: "#3022", customer: "Phoenix Baker", total: 1290 },
];

const table = useTable({
  rows: orders,
  getRowId: (o) => o.id,
  columns: [
    { key: "ref", header: "Order" },
    { key: "customer", header: "Customer", width: "grow" },
    { key: "total", header: "Total", align: "end",
      cell: (o) => \`$\${o.total.toLocaleString("en-US")}\`, value: (o) => o.total },
  ],

  {/* { detail } instead of { children } — same option, same chevron, same expanded set */}
  expansion: (o) => ({ detail: <div className="text-sm">Lines for {o.ref} would render here.</div> }),
});

<Table table={table} size="sm" />`
          }
        />
      }
    />
  );
}

/* ══════════════════════════════════════════════════ D · LAYOUT & STATES */

/* ── D1 · stickyHeader + maxHeight ───────────────────────────────────────── */

const MAX_HEIGHTS = ["240", "320", "480"] as const;

function StickyBlock() {
  const [sticky, setSticky] = React.useState(true);
  const [height, setHeight] = React.useState<(typeof MAX_HEIGHTS)[number]>("320");

  const table = useTable({ rows: MEMBERS, columns: MEMBER_COLUMNS, getRowId: (row) => row.id, paginate: false });

  return (
    <TableStory
      title="stickyHeader + maxHeight — a scroller with a frozen head"
      description={
        <>
          <C>stickyHeader</C> alone does nothing: it freezes the header <em>inside the scroller</em>, and without a <C>maxHeight</C> there is no scroller to
          freeze it in — the page scrolls instead. Pair them.
        </>
      }
      preview={<Table table={table} size="sm" stickyHeader={sticky} maxHeight={sticky ? Number(height) : undefined} />}
      controls={
        <>
          <ControlToggle label="Sticky header" checked={sticky} onChange={setSticky} />
          <ControlSelect label="Max height" value={height} options={MAX_HEIGHTS} onChange={setHeight} />
          <Note className="col-span-full sm:col-span-2">
            48 rows with <C>paginate: false</C>, so the scroller has something to do. Turn sticky off and the whole 48 render inline.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`{/* \`paginate: false\` on the ENGINE — the scroller is the whole list, not a page of it */}
const table = useTable({ rows, columns, getRowId: (r) => r.id, paginate: false });

<Table
  table={table}
  size="sm"${
    sticky
      ? `
  stickyHeader
  maxHeight={${height}}   {/* px — without it there is no scroller to freeze the header in */}`
      : ""
  }
/>`}
        />
      }
    />
  );
}

/* ── D2 · responsive cards ───────────────────────────────────────────────── */

const CARD_COLUMNS: TableColumns<Member, "name" | "status" | "role" | "email" | "phone" | "seats"> = [
  // `primary` promotes the column into the card's title row.
  { key: "name", header: "Name", width: "grow", cardPriority: "primary", cell: (row) => <MemberIdentity row={row} />, value: (row) => row.name },
  { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} />, value: (row) => row.status },
  { key: "role", header: "Role", sortable: true },
  // `hidden` drops it from CARDS only — the table still renders it.
  { key: "email", header: "Email", cardPriority: "hidden" },
  { key: "phone", header: "Phone", cardPriority: "hidden" },
  { key: "seats", header: "Seats", align: "end", sortable: true },
];

/** Live viewport width — the card stack switches on Tailwind's `md`, so the reader needs to see it. */
function useViewportWidth() {
  const [width, setWidth] = React.useState(() => (typeof window === "undefined" ? 0 : window.innerWidth));
  React.useEffect(() => {
    const root = document.documentElement;
    const read = () => setWidth(window.innerWidth);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  return width;
}

function CardsBlock() {
  const [cards, setCards] = React.useState(true);
  const width = useViewportWidth();
  const narrow = width > 0 && width < 768;

  const table = useTable({ rows: MEMBERS_5, columns: CARD_COLUMNS, getRowId: (row) => row.id, selection: "multiple" });

  return (
    <TableStory
      title="responsive: cards — a real list under 768px"
      description={
        <>
          A <C>{"<table>"}</C> cannot become cards without <C>display:block</C> on <C>tr</C>/<C>td</C>, which destroys the accessibility tree — so{" "}
          <C>{'responsive="cards"'}</C> mounts a second render path that emits a real <C>{"<ul>/<li>"}</C>. Only one path is live at a time.
        </>
      }
      preview={<Table table={table} size="sm" responsive={cards ? "cards" : "scroll"} rowActions={() => [{ display: "menu", items: [{ label: "Edit" }] }]} />}
      controls={
        <>
          <ControlToggle label="Card stack" checked={cards} onChange={setCards} />
          <Readout label="Viewport" value={`${width}px`} />
          <Readout label="Live path" value={cards && narrow ? "card stack" : "table"} />
          <Note className="col-span-full">
            The switch is <strong>viewport</strong>-based (Tailwind&apos;s <C>md</C>), not container-based, so narrowing this stage will not do it —{" "}
            <strong>narrow the browser window below 768px</strong> and the readout flips. In cards, <C>cardPriority: &quot;primary&quot;</C> promotes Name into
            the card&apos;s title row, <C>&quot;hidden&quot;</C> drops Email and Phone from the cards only, and the stack grows its own &ldquo;Sort by&rdquo;
            select because there is no header row left to click.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const columns = [
  {/* promoted into the card's title row */}
  { key: "name", header: "Name", width: "grow", cardPriority: "primary" },

  { key: "status", header: "Status" },
  { key: "role", header: "Role", sortable: true },

  {/* dropped from CARDS only — the table still renders them */}
  { key: "email", header: "Email", cardPriority: "hidden" },
  { key: "phone", header: "Phone", cardPriority: "hidden" },

  { key: "seats", header: "Seats", align: "end", sortable: true },
];

<Table table={table} size="sm" responsive="${cards ? "cards" : "scroll"}" />`}
        />
      }
    />
  );
}

/* ── D3 · pagination ─────────────────────────────────────────────────────── */

const PAGINATION_VARIANTS = ["numbered", "compact", "minimal"] as const;

/** Deliberately NOT one of Pagination's defaults — that is what makes the trap visible. */
const MATCHING_OPTIONS = [8, 16, 24, 48];

function PaginationBlock() {
  const [variant, setVariant] = React.useState<(typeof PAGINATION_VARIANTS)[number]>("numbered");
  const [footer, setFooter] = React.useState(true);
  const [matchOptions, setMatchOptions] = React.useState(true);
  const [gotoField, setGotoField] = React.useState(false);

  // Controlled, so the footer's own select and this block's state cannot disagree.
  const [pageSize, setPageSize] = React.useState(8);

  const table = useTable({ rows: MEMBERS, columns: MEMBER_COLUMNS, getRowId: (row) => row.id, paginate: { pageSize, onPageSizeChange: setPageSize } });

  return (
    <TableStory
      title="pagination — the footer, and the pageSizeOptions trap"
      description={
        <>
          <C>pagination</C> is a <strong>view</strong> prop that draws the footer; <C>paginate</C> is the <strong>engine</strong> option that decides whether
          rows are sliced at all. Keep them straight — the &ldquo;Why&rdquo; section below has the failure that made them separate. It takes three shapes, same
          widening as <C>toolbar.search</C>: <C>true</C> for the defaults, a string for the variant, an object for the footer&rsquo;s look.
        </>
      }
      preview={
        <Table
          table={table}
          size="sm"
          pagination={footer ? (gotoField ? { variant, goto: true } : variant) : false}
          pageSizeOptions={matchOptions ? MATCHING_OPTIONS : undefined}
        />
      }
      controls={
        <>
          <ControlToggle label="Footer" checked={footer} onChange={setFooter} />
          <ControlSelect label="Variant" value={variant} options={PAGINATION_VARIANTS} onChange={setVariant} />
          <ControlToggle label="Page size options includes 8" checked={matchOptions} onChange={setMatchOptions} />
          <ControlToggle label="Goto — the object form" checked={gotoField} onChange={setGotoField} />
          <Readout label="Page" value={`${table.page} of ${table.pageCount} · ${pageSize}/page`} />
          <Note className="col-span-full">
            {matchOptions ? (
              <>
                Turn that toggle off to see the trap: with the default <C>[10, 25, 50, 100]</C> and a page size of 8, the select has no matching option and
                reads <strong>&ldquo;10&rdquo;</strong> while the table keeps paging in 8s.
              </>
            ) : (
              <>
                There it is — the footer says <strong>10</strong> per page and the table is rendering <strong>{pageSize}</strong>. Nothing warns.{" "}
                <C>pageSizeOptions</C> must contain the size you actually use.
              </>
            )}{" "}
            <C>numbered</C> also needs container room (≈46rem) for its number strip; below that it silently renders the compact readout instead. The <C>goto</C>{" "}
            toggle switches to the object form — <C>align</C>, <C>color</C>, <C>goto</C> and <C>siblingCount</C> are reachable there and nowhere else. Only
            those: anything <C>useTable()</C> owns is absent by design, so the object cannot become a second state channel.
          </Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const [pageSize, setPageSize] = useState(8);

const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  paginate: { pageSize, onPageSizeChange: setPageSize },
});

<Table
  table={table}
  size="sm"${
    footer
      ? `
  ${gotoField ? `pagination={{ variant: "${variant}", goto: true }}` : `pagination="${variant}"`}
${
  matchOptions
    ? `
  {/* must contain \`pageSize\` — otherwise the select shows no matching option */}
  pageSizeOptions={[${MATCHING_OPTIONS.join(", ")}]}`
    : `
  {/* ✗ omitted — the default is [10, 25, 50, 100], which does not contain 8,
      so the select reads "10" while the table pages in 8s */}`
}`
      : `

  {/* the FOOTER is off — but the engine still slices, so 40 rows are unreachable.
      If you do not want pages at all, say \`paginate: false\` on the hook instead. */}
  pagination={false}`
  }
/>`}
        />
      }
    />
  );
}

/* ── D4 · states ─────────────────────────────────────────────────────────── */

const PHASES = [
  { value: "loading", label: "loading" },
  { value: "loaded", label: "loaded" },
  { value: "empty", label: "empty (no data)" },
  { value: "nomatch", label: "empty (no match)" },
  { value: "custom", label: "empty (custom node)" },
  { value: "error", label: "error + retry" },
  { value: "customerror", label: "error (custom node)" },
] as const;
type Phase = (typeof PHASES)[number]["value"];

const PHASE_NOTE: Record<Phase, React.ReactNode> = {
  loading: (
    <>
      Skeleton rows at the real row height, so flipping to <strong>loaded</strong> shifts nothing. The header, toolbar and footer stay mounted the whole way and{" "}
      <C>aria-busy</C> goes on the table.
    </>
  ),
  loaded: <>The ordinary path — compare the row boxes against the skeleton and nothing moves.</>,
  empty: <>No data at all, so there is nothing to clear and the copy does not offer to.</>,
  nomatch: (
    <>
      A different message: a query found nothing, so the copy <strong>names the query</strong> and offers Clear filters. Same empty body, three different
      sentences — and <strong>there is no separate no-match prop</strong>, so a custom <C>empty</C> has to keep that split itself. See the next phase.
    </>
  ),
  custom: (
    <>
      <C>empty</C> takes any node, but reach for a <C>{"<Callout>"}</C> of your own before anything else — it is what the default already is, so your copy
      arrives in the same shape. Use <strong>Custom visual</strong> to swap the glyph for one of the four drawings; a table body is card-scale, so{" "}
      <C>size=&quot;sm&quot;</C> plus a glyph is the usual answer and a drawing starts standing in front of the rows instead of inside them.
      <br />
      <strong>The one thing a custom empty must not drop:</strong> <C>empty</C> is ONE slot for both no-data and no-match, so passing it replaces the
      default&apos;s three-sentence split. <strong>Type something in the search box</strong> — this Callout branches on <C>table.isFiltered</C> and swaps its
      copy and its action, which is the whole reason <C>useTable()</C> hands back <C>isFiltered</C>, <C>query</C> and <C>clearFilters</C>. A custom empty that
      ignores them offers &ldquo;Invite a member&rdquo; to someone whose search just missed.
    </>
  ),
  error: (
    <>
      A string becomes an error-tone <C>{"<Callout>"}</C>; <C>onRetry</C> adds the action.
    </>
  ),
  customerror: (
    <>
      A <strong>node</strong> error replaces the body as-is — so it is yours entirely, and <C>onRetry</C> is not read: the retry has to be an action you put in
      it. Worth it when one sentence is not enough (a status-page link, a support id) or when one action is not enough. Note it keeps the GLYPH: `color="error"`
      is what makes a failure read as one, and a drawing has no colour axis to carry it.
    </>
  ),
};

const LOADING_ROWS = ["3", "5", "8"] as const;

/* The `custom` empty is a Callout you spell yourself — the default already is one, so the choice is
 * only WHICH visual it carries. Each option names the prop it sets, because `Inbox` and `documents`
 * are two different props and look like peers in a select. */
const CUSTOM_VISUALS = ["icon: Inbox", ...ILLUSTRATION_TYPES.map((t) => `illustration: ${t}`)] as const;
type CustomVisual = (typeof CUSTOM_VISUALS)[number];

/** One source of truth for the custom empty's visual — the preview and the snippet both read it. */
function customVisualProps(visual: CustomVisual): CalloutVisual {
  const [kind, name] = visual.split(": ") as [string, string];
  return kind === "illustration" ? { illustration: name as IllustrationType } : { icon: <InboxIcon /> };
}

function customVisualSource(visual: CustomVisual) {
  const [kind, name] = visual.split(": ") as [string, string];
  return kind === "illustration" ? `illustration="${name}"` : `icon={<InboxIcon />}`;
}

function StatesBlock() {
  const [phase, setPhase] = React.useState<Phase>("loading");
  const [loadingRows, setLoadingRows] = React.useState<(typeof LOADING_ROWS)[number]>("5");
  const [customVisual, setCustomVisual] = React.useState<CustomVisual>("icon: Inbox");

  const table = useTable({
    // `nomatch` needs real rows for the query to find none of — every other phase has no data.
    rows: phase === "loaded" || phase === "nomatch" ? MEMBERS_5 : EMPTY_MEMBERS,
    columns: MEMBER_COLUMNS,
    getRowId: (row) => row.id,
    // Seeded with a query that matches nothing, so the filtered-to-empty copy is on screen without
    // the reader having to type it.
    defaultQuery: phase === "nomatch" ? "Stripe" : "",
  });

  return (
    <TableStory
      title="States — loading, three empties, and an error"
      description="The body is the only thing that swaps: the card header, the toolbar and the pager stay mounted through every phase, which is why the table's shape never jumps."
      preview={
        <Table
          table={table}
          size="sm"
          title="Team members"
          toolbar={{ search: true }}
          pagination
          loading={phase === "loading"}
          loadingRows={Number(loadingRows)}
          error={
            phase === "error" ? (
              "Couldn't load members"
            ) : phase === "customerror" ? (
              // A NODE error owns the whole body — `onRetry` is not read, so the retry lives here.
              <Callout
                color="error"
                size="sm"
                icon={<AlertCircleIcon />}
                title="Couldn't reach the members service"
                description="We retried twice and gave up. If this keeps happening, the status page will say why."
                actions={[
                  { label: "Try again", onClick: () => setPhase("loading"), leading: <RefreshCwIcon />, variant: "primary" },
                  { label: "Status page", href: "/components/table", leading: <ExternalLinkIcon /> },
                ]}
              />
            ) : undefined
          }
          onRetry={phase === "error" ? () => setPhase("loading") : undefined}
          empty={
            phase === "custom" ? (
              // `empty` is ONE slot for both nothing-yet and nothing-matched, so a custom one owes
              // the split the default gives away for free. Type in the search box to see it flip.
              <Callout
                size="sm"
                {...customVisualProps(customVisual)}
                title={table.isFiltered ? "No matching members" : "No members yet"}
                description={
                  table.isFiltered
                    ? "Try a different search, or clear the filters to see everyone."
                    : "Invite your first teammate, or import a CSV to get everyone in at once."
                }
                actions={
                  table.isFiltered
                    ? [{ label: "Clear filters", onClick: table.clearFilters }]
                    : [
                        { label: "Invite a member", onClick: () => {}, leading: <PlusIcon />, variant: "primary" },
                        { label: "Import a CSV", onClick: () => {} },
                      ]
                }
              />
            ) : undefined
          }
        />
      }
      controls={
        <>
          <ControlSelect label="Phase" value={phase} options={PHASES} onChange={setPhase} />
          <ControlSelect label="Loading rows" value={loadingRows} options={LOADING_ROWS} onChange={setLoadingRows} />
          <ControlSelect label="Custom visual" value={customVisual} options={[...CUSTOM_VISUALS]} onChange={setCustomVisual} />
          <Note className="col-span-full sm:col-span-3">{PHASE_NOTE[phase]}</Note>
        </>
      }
      footer={
        <CodeBlock
          code={`const { data, error, isLoading, refetch } = useMembers();

const table = useTable({ rows: data ?? [], columns, getRowId: (r) => r.id });

{/* the engine holds the rows; loading / error / empty are the VIEW's — they describe the body */}
<Table
  table={table}
  size="sm"
  title="Team members"
  toolbar={{ search: true }}
  pagination
  loading={isLoading}
  loadingRows={${loadingRows}}${
    phase === "customerror"
      ? ""
      : `
  error={error ? "Couldn't load members" : undefined}
  onRetry={refetch}`
  }${
    phase === "custom"
      ? `

  {/* Replaces the DEFAULT empty Callout when its copy is not the right invitation.
      Spell your own Callout rather than a bare div — the default already is one,
      so this arrives in the same shape. A table body is card-scale: size="sm".

      \`empty\` is ONE slot for BOTH nothing-yet and nothing-matched, so a custom one
      owes the split the default gives away for free — otherwise it offers "Invite
      a member" to someone whose search just missed. That is what \`isFiltered\`,
      \`query\` and \`clearFilters\` on the hook result are for. */}
  empty={
    <Callout
      size="sm"
      ${customVisualSource(customVisual)}
      title={table.isFiltered ? "No matching members" : "No members yet"}
      description={
        table.isFiltered
          ? "Try a different search, or clear the filters to see everyone."
          : "Invite your first teammate, or import a CSV to get everyone in at once."
      }
      actions={
        table.isFiltered
          ? [{ label: "Clear filters", onClick: table.clearFilters }]
          : [
              { label: "Invite a member", onClick: () => {}, leading: <PlusIcon />, variant: "primary" },
              { label: "Import a CSV", onClick: () => {} },
            ]
      }
    />
  }`
      : phase === "customerror"
        ? `

  {/* A NODE error replaces the body as-is, so it is yours entirely — and \`onRetry\`
      is NOT read in that case, which is why it is absent here: the retry has to be
      an action you put in the node. */}
  error={
    <Callout
      color="error"
      size="sm"
      icon={<AlertCircleIcon />}
      title="Couldn't reach the members service"
      description="We retried twice and gave up. If this keeps happening, the status page will say why."
      actions={[
        { label: "Try again", onClick: refetch, leading: <RefreshCwIcon />, variant: "primary" },
        { label: "Status page", href: "/status", leading: <ExternalLinkIcon /> },
      ]}
    />
  }`
        : ""
  }
/>`}
        />
      }
    />
  );
}

/* ═══════════════════════════════════════════════════════════════ the section */

export function TableCapabilities() {
  return (
    <>
      <section id="columns" className="flex scroll-mt-28 flex-col gap-10">
        <Category
          divider="bottom"
          title="Columns"
          description="The column set IS the table's shape — what a cell says, how it sorts, and how it claims horizontal space."
        />
        <ValueColumnsBlock />
        <SortableBlock />
        <AlignBlock />
        <WidthBlock />
        <PinBlock />
        <OverflowBlock />
        <BandedBlock />
      </section>

      <section id="toolbar" className="flex scroll-mt-28 flex-col gap-10">
        <Category
          divider="bottom"
          title="Toolbar, filters, header"
          description="The band above the rows is three switches — search, the Columns menu, and a free node slot. Filters are declared on the COLUMNS and the band just grows a control for each. None of it owns state: every control writes to the same useTable instance, which is why you can drive it from outside, or replace it entirely."
        />
        <ToolbarBandBlock />
        <SearchBlock />
        <FiltersBlock />
        <FilterChipsBlock />
        <ToolbarActionsBlock />
        <CustomToolbarBlock />
        <VisibilityBlock />
        <HeaderBlock />
      </section>

      <section id="rows" className="flex scroll-mt-28 flex-col gap-10">
        <Category divider="bottom" title="Rows & interaction" description="Selecting, acting, clicking, and the two things a row can expand into." />
        <SelectionBlock />
        <DisabledRowsBlock />
        <BulkActionsBlock />
        <RowActionsBlock />
        <RowMenuVocabularyBlock />
        <RowClickBlock />
        <TreeBlock />
        <DetailPanelBlock />
      </section>

      <section id="layout" className="flex scroll-mt-28 flex-col gap-10">
        <Category
          divider="bottom"
          title="Layout & states"
          description="How the table behaves when the space runs out, and what the body shows when there is no data."
        />
        <StickyBlock />
        <CardsBlock />
        <PaginationBlock />
        <StatesBlock />
      </section>
    </>
  );
}
