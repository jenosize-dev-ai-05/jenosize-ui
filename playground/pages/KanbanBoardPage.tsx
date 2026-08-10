import * as React from "react";

import { Avatar } from "../../src/components/avatar/Avatar";
import { Badge } from "../../src/components/badge/Badge";
import { Button } from "../../src/components/button/Button";
import { Card } from "../../src/components/card/Card";
import { CreditCardIcon, ShieldCheckIcon } from "../../src/components/icons/core";
import { Indicator } from "../../src/components/indicator/Indicator";
import { KanbanBoard } from "../../src/components/kanban-board/KanbanBoard";
import { useKanban } from "../../src/components/kanban-board/use-kanban";
import { Progress } from "../../src/components/progress/Progress";
import { Switch } from "../../src/components/switch/Switch";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

import type { KanbanColumn, KanbanMove } from "../../src/components/kanban-board/columns";
import type { KanbanCardSurface, KanbanSize, KanbanSurface } from "../../src/components/kanban-board/shared";
import type { SemanticColor } from "../../src/lib/color";

/* ────────────────────────────────────────────────────────────────────────────
 * KanbanBoard — story-first.
 *
 * The page sells the thesis before it documents the API, because the thesis is the whole component:
 * the library dictates the SLOT and the caller owns what a card SAYS. So the hero is a real board
 * with a genuinely designed card, and the story right after it renders the SAME board twice with two
 * different `card()` functions — nothing communicates "the card is yours" faster.
 * ──────────────────────────────────────────────────────────────────────────── */

interface Ticket {
  id: string;
  title: string;
  status: "backlog" | "todo" | "doing" | "review";
  squad: "auth" | "billing";
  owner: string;
  tag: string;
  due: string;
  comments: number;
}

const COLUMNS = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To Do" },
  { id: "doing", title: "In Progress" },
  { id: "review", title: "For Review", emptyMessage: "Nothing waiting on a reviewer." },
] as const satisfies readonly KanbanColumn<string>[];

/** The enum controls' option lists — the unions spelled once, for `<ControlSelect>`. */
const KANBAN_SIZES = ["sm", "md"] as const satisfies readonly KanbanSize[];
const KANBAN_SURFACES = ["elevated", "outlined", "subtle", "plain"] as const satisfies readonly KanbanSurface[];
/** The card's union is the same one MINUS `plain` — a card is the drag object, so it always draws a box.
 * It defaults to `outlined`, the COLUMN's member: the shipped board is flat throughout. */
const KANBAN_CARD_SURFACES = ["elevated", "outlined", "subtle"] as const satisfies readonly KanbanCardSurface[];

/** The one cap the capacity story enforces — the caller's constant, not a column field. */
const CAPACITY: Record<string, number | undefined> = { doing: 2 };

/**
 * The pipeline story's stages. A tone per stage is the caller's own vocabulary — the board has no
 * `tone` field, because a column's colour is part of what its header SAYS, and that is a caller node.
 */
const STAGES = [
  { id: "backlog", label: "New", color: "neutral" },
  { id: "todo", label: "Qualified", color: "info" },
  { id: "doing", label: "In progress", color: "brand" },
  { id: "review", label: "Won", color: "success" },
] as const satisfies readonly { id: (typeof COLUMNS)[number]["id"]; label: string; color: SemanticColor }[];

/**
 * Tally the caller's OWN rows, because `columns` is an input to `useKanban` and `board` is in its
 * temporal dead zone while a `trailing` node is being built.
 */
function tally(rows: readonly { status: string }[]): Record<string, number> {
  const n: Record<string, number> = {};
  for (const row of rows) n[row.status] = (n[row.status] ?? 0) + 1;
  return n;
}

/* `collapsible` is opt-in on both axes (it defaults to `false`), so a lane that is meant to fold
   says so — same as a column. `leading` is the lane's own slot, same contract as a column's: a caller
   node, sized by the shared `<Slot>` cap, never `aria-hidden`ed — and it survives a collapse, which
   is the point of putting a glyph there rather than in the title string. */
const LANES = [
  { id: "auth", title: "Auth squad", collapsible: true, leading: <ShieldCheckIcon /> },
  { id: "billing", title: "Billing squad", collapsible: true, leading: <CreditCardIcon /> },
] as const;

const SEED: readonly Ticket[] = [
  { id: "t1", title: "Reset password flow", status: "backlog", squad: "auth", owner: "Ana Ko", tag: "auth", due: "Fri", comments: 2 },
  { id: "t2", title: "SSO metadata endpoint", status: "backlog", squad: "auth", owner: "Jo Diaz", tag: "auth", due: "Mon", comments: 0 },
  { id: "t3", title: "Invoice PDF renderer", status: "todo", squad: "billing", owner: "Mia Park", tag: "billing", due: "Wed", comments: 5 },
  { id: "t4", title: "Dunning email schedule", status: "todo", squad: "billing", owner: "Ana Ko", tag: "billing", due: "Thu", comments: 1 },
  { id: "t5", title: "Seat-based proration", status: "doing", squad: "billing", owner: "Jo Diaz", tag: "billing", due: "Today", comments: 3 },
  { id: "t6", title: "Device trust prompt", status: "doing", squad: "auth", owner: "Mia Park", tag: "auth", due: "Today", comments: 0 },
];

/**
 * Apply a reported move. The board never mutates `items` — this is the caller's half of the contract,
 * and it is the one place `to.index`'s `arrayMove` convention has to be honoured: REMOVE first, then
 * insert, or a same-column drag to the end lands one slot short.
 */
function applyMove<Id extends string, Row extends { id: string; status: Id }>(rows: readonly Row[], move: KanbanMove<Id>): readonly Row[] {
  const moving = rows.find((r) => r.id === move.id);
  if (!moving) return rows;
  const without = rows.filter((r) => r.id !== move.id);
  const target = without.filter((r) => r.status === move.to.column);
  const anchor = target[move.to.index];
  const at = anchor === undefined ? without.length : without.indexOf(anchor);
  const next = [...without];
  next.splice(at, 0, { ...moving, status: move.to.column });
  return next;
}

/* ── snippets ─────────────────────────────────────────────────────────────
 * Written BEFORE the page and inlined here, because `snippet:check` rejects a page-local const in
 * shown code: every snippet has to stand on its own. */

const HERO_CODE = `const COLUMNS = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To Do" },
  { id: "doing", title: "In Progress" },
] as const;

const [tickets, setTickets] = React.useState(myTickets);

// The board never mutates \`items\` — reporting the move is the library's half, applying it is
// yours. \`to.index\` is an arrayMove index: REMOVE first, then insert, or a same-column drag
// to the end lands one slot short.
function applyMove(rows, move) {
  const moving = rows.find((r) => r.id === move.id);
  if (!moving) return rows;
  const without = rows.filter((r) => r.id !== move.id);
  const anchor = without.filter((r) => r.status === move.to.column)[move.to.index];
  const at = anchor === undefined ? without.length : without.indexOf(anchor);
  const next = [...without];
  next.splice(at, 0, { ...moving, status: move.to.column });
  return next;
}

const board = useKanban({
  items: tickets,
  columns: COLUMNS,
  getItemId: (t) => t.id,
  getColumnId: (t) => t.status,
  getItemLabel: (t) => t.title,   // the ONE string the library reads
  onMove: (move) => setTickets((rows) => applyMove(rows, move)),

  // DATA → NODE. The library renders this and never parses it.
  card: (t) => (
    <>
      <p className="text-sm font-medium text-primary">{t.title}</p>
      <div className="flex items-center justify-between gap-2">
        <Badge size="sm">{t.tag}</Badge>
        <Avatar name={t.owner} size="xs" />
      </div>
    </>
  ),
});

<KanbanBoard aria-label="Sprint board" board={board} />`;

const TWO_CARDS_CODE = `{/* one board, two card designs — the same items, the same slots */}

const COLUMNS = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To Do" },
  { id: "doing", title: "In Progress" },
] as const;

const [compact, setCompact] = React.useState(false);
const [tickets, setTickets] = React.useState(myTickets);

// rich — a real ticket
const richCard = (t) => (
  <>
    <p className="text-sm font-medium text-primary">{t.title}</p>
    <div className="flex items-center justify-between gap-2">
      <Badge size="sm">{t.tag}</Badge>
      <Avatar name={t.owner} size="xs" />
    </div>
  </>
);

// compact — a triage queue, one line per row
const compactCard = (t) => (
  <div className="flex items-center gap-2">
    <Indicator color="brand" />
    <p className="min-w-0 flex-1 truncate text-sm text-primary">{t.title}</p>
  </div>
);

const board = useKanban({
  items: tickets,
  columns: COLUMNS,
  getItemId: (t) => t.id,
  getColumnId: (t) => t.status,
  getItemLabel: (t) => t.title,
  card: compact ? compactCard : richCard,   // the ONE thing that differs
  onMove: (move) => setTickets((rows) => applyMove(rows, move)),   // applyMove: see "A real board"
});

<KanbanBoard aria-label="Two card designs" board={board} />`;

const MIXED_CARDS_CODE = `{/* \`card\` is DATA → NODE, so ONE function renders as many card designs as the data has
    kinds — all of them on the board at once. The library reads \`getItemLabel\` and nothing
    else, so a bug, a rollout and a sticky note are the same drag item to it. */}

const WORK = [
  { id: "w1", title: "Checkout 500s on retry", status: "todo", kind: "bug", severity: "P1", owner: "Ana Ko" },
  { id: "w2", title: "Move avatars to the CDN", status: "todo", kind: "task", tag: "infra", owner: "Jo Diaz" },
  { id: "w3", title: "Release notes freeze on Thursday", status: "todo", kind: "note" },
  { id: "w4", title: "Search reindex", status: "doing", kind: "rollout", progress: 62 },
  { id: "w5", title: "Timezone drift on invoices", status: "doing", kind: "bug", severity: "P2", owner: "Mia Park" },
  { id: "w6", title: "Empty states for the tree", status: "doing", kind: "task", tag: "ui", owner: "Ana Ko" },
  { id: "w7", title: "Payments v2 canary", status: "review", kind: "rollout", progress: 90 },
  { id: "w8", title: "Docs for useKanban", status: "review", kind: "task", tag: "docs", owner: "Jo Diaz" },
];

const [work, setWork] = React.useState(WORK);

const board = useKanban({
  items: work,
  columns: [
    { id: "todo", title: "To Do" },
    { id: "doing", title: "In Progress" },
    { id: "review", title: "For Review" },
  ] as const,
  getItemId: (w) => w.id,
  getColumnId: (w) => w.status,
  getItemLabel: (w) => w.title,
  onMove: (move) => setWork((rows) => applyMove(rows, move)),   // applyMove: see "A real board"

  // ONE card function, four shapes — branch on your own data, never on anything the board knows.
  card: (w) => {
    if (w.kind === "note") return <p className="text-sm text-tertiary">{w.title}</p>;

    if (w.kind === "bug") {
      return (
        <>
          <div className="flex items-center justify-between gap-2">
            <Badge color="error" size="sm">{w.severity}</Badge>
            <Avatar name={w.owner} size="xs" />
          </div>
          <p className="text-sm font-medium text-primary">{w.title}</p>
        </>
      );
    }

    if (w.kind === "rollout") {
      return (
        <>
          <p className="text-sm font-medium text-primary">{w.title}</p>
          <Progress aria-label={\`\${w.title} rollout\`} size="sm" value={w.progress} valuePosition="right" />
        </>
      );
    }

    return (
      <>
        <p className="text-sm font-medium text-primary">{w.title}</p>
        <div className="flex items-center justify-between gap-2">
          <Badge size="sm">{w.tag}</Badge>
          <Avatar name={w.owner} size="xs" />
        </div>
      </>
    );
  },
});

<KanbanBoard aria-label="Mixed work board" board={board} />`;

function buildNoDragCode(grip: boolean) {
  return `{/* A gesture that BEGINS on a button, link or input belongs to that control, never to the
    board. \`data-kanban-nodrag\` is the opt-out for anything the default selector misses —
    and \`handle="grip"\` is the structural answer when the whole body is interactive. */}

const [opened, setOpened] = React.useState(null);

const board = useKanban({
  items: myTickets,   // static — this story never moves a card
  columns: [
    { id: "backlog", title: "Backlog" },
    { id: "todo", title: "To Do" },
  ] as const,
  getItemId: (t) => t.id,
  getColumnId: (t) => t.status,
  getItemLabel: (t) => t.title,
  onMove: () => {},
  card: (t) => (
    <>
      <p className="text-sm font-medium text-primary">{t.title}</p>
      <Button onClick={() => setOpened(t.title)} size="sm" variant="secondary">
        Open ticket
      </Button>
    </>
  ),
});

<KanbanBoard aria-label="Interactive card content" board={board}${grip ? ' handle="grip"' : ""} />`;
}

const PAGING_CODE = `{/* The hook holds NO fetched cards: \`loadMore\` resolves once you have appended
    them to \`items\`. Reject to mark the cell failed — the loader row becomes a retry. */}

const [items, setItems] = React.useState(myFirstPage);

const board = useKanban({
  items,
  columns: [{ id: "todo", title: "Queue" }] as const,
  getItemId: (t) => t.id,
  getColumnId: () => "todo",
  getItemLabel: (t) => t.title,
  card: (t) => <p className="text-sm text-primary">{t.title}</p>,
  onMove: () => {},
  paging: {
    hasMore: () => items.length < 9,
    loadMore: async (cell) => {
      const page = await fetchPage(cell);
      setItems((rows) => [...rows, ...page]);
    },
    total: () => 9,   // the header count and the WIP check read THIS, not the loaded length
  },
});

<KanbanBoard aria-label="Paged queue" board={board} />`;

const LANES_CODE = `{/* Present ⇒ swimlanes. Both fields are required, so \`{}\` is a type error. */}

const [tickets, setTickets] = React.useState(myTickets);

const board = useKanban({
  items: tickets,
  columns: [
    { id: "todo", title: "To Do" },
    { id: "doing", title: "In Progress" },
    { id: "review", title: "For Review" },
  ] as const,
  getItemId: (t) => t.id,
  getColumnId: (t) => t.status,
  getItemLabel: (t) => t.title,
  card: (t) => (
    <div className="flex items-center gap-2">
      <Indicator color="brand" />
      <p className="min-w-0 flex-1 truncate text-sm text-primary">{t.title}</p>
    </div>
  ),
  onMove: (move) => setTickets((rows) => applyMove(rows, move)),   // applyMove: see "A real board"
  lanes: {
    // \`collapsible\` is off by default on a lane too — this is what puts the chevron in the gutter.
    // \`leading\` is the lane's own slot: a caller node, never aria-hidden'd, and it stays in the
    // gutter when the lane folds.
    lanes: [
      { id: "auth", title: "Auth squad", collapsible: true, leading: <ShieldCheckIcon /> },
      { id: "billing", title: "Billing squad", collapsible: true, leading: <CreditCardIcon /> },
    ] as const,
    getLaneId: (t) => t.squad,
  },
});

<KanbanBoard aria-label="Board by squad" board={board} />`;

const CAPACITY_CODE = `{/* The header draws NO count of its own — \`trailing\` is a caller node, so the chip is
    yours to compose (and to tint). Capacity is the same deal: the readout here, the veto in
    \`canMove\`. The same-column escape is not optional — an intra-column reorder does not
    change the count, and refusing it makes a full column unsortable. */}

const CAP = { doing: 2 };

const [tickets, setTickets] = React.useState(myTickets);

const counts = React.useMemo(() => {
  const n = {};
  for (const t of tickets) n[t.status] = (n[t.status] ?? 0) + 1;
  return n;
}, [tickets]);

{/* \`columns\` is an INPUT to \`useKanban\`, so \`board\` is in its temporal dead zone here —
    the tally has to come from \`tickets\`, which you hold anyway. */}
const columns = React.useMemo(
  () =>
    [
      { id: "todo", title: "To Do" },
      { id: "doing", title: "In Progress" },
    ].map((c) => {
      const full = CAP[c.id] !== undefined && (counts[c.id] ?? 0) >= CAP[c.id];
      return {
        ...c,
        trailing: (
          <span className={full ? "text-warning-primary" : undefined}>
            <Badge seamless shape="pill" size="sm">
              {CAP[c.id] === undefined ? (counts[c.id] ?? 0) : \`\${counts[c.id] ?? 0}/\${CAP[c.id]}\`}
            </Badge>
          </span>
        ),
      };
    }),
  [counts]
);

const board = useKanban({
  items: tickets,
  columns,
  getItemId: (t) => t.id,
  getColumnId: (t) => t.status,
  getItemLabel: (t) => t.title,
  card: (t) => (
    <div className="flex items-center gap-2">
      <Indicator color="brand" />
      <p className="min-w-0 flex-1 truncate text-sm text-primary">{t.title}</p>
    </div>
  ),

  // Deferred, so \`board\` IS assigned by the time a drag calls this. \`columnCount\` resolves
  // \`paging.total\` before the loaded length — a cap is about the stage, not the page.
  // The \`: boolean\` is REQUIRED, not style: without it TS cannot infer \`board\` from an
  // initializer that references \`board\` (TS7022/TS7023).
  canMove: (m): boolean => m.from.column === m.to.column || board.columnCount(m.to.column) < (CAP[m.to.column] ?? Infinity),

  onMove: (move) => setTickets((rows) => applyMove(rows, move)),   // applyMove: see "A real board"
});

<KanbanBoard aria-label="Capacity-limited board" board={board} />`;

/**
 * The kitchen sink's code-gen.
 *
 * A MODULE-level builder rather than a local `const code = …`: `snippet:check` reconstructs a shown
 * snippet statically, and it can fold a `buildXxx(...)` call but not a local it never sees. The state
 * it serialises is the same state the preview renders from, so the two cannot drift.
 */
function buildBoardCode({
  cardSurface,
  collapsible,
  glyph,
  grip,
  lanes,
  loading,
  reorder,
  size,
  surface,
}: {
  cardSurface: KanbanCardSurface;
  collapsible: boolean;
  glyph: boolean;
  grip: boolean;
  lanes: boolean;
  loading: boolean;
  reorder: boolean;
  size: KanbanSize;
  surface: KanbanSurface;
}) {
  const options = [
    `const [tickets, setTickets] = React.useState(myTickets);`,
    ``,
    `// The header draws no count of its own — \`trailing\` is a caller node. \`columns\` is an`,
    `// INPUT to \`useKanban\`, so the tally comes from \`tickets\`, not from \`board\`.`,
    `const counts = React.useMemo(() => {`,
    `  const n = {};`,
    `  for (const t of tickets) n[t.status] = (n[t.status] ?? 0) + 1;`,
    `  return n;`,
    `}, [tickets]);`,
    ``,
    `const columns = React.useMemo(`,
    `  () =>`,
    `    [`,
    `      { id: "backlog", title: "Backlog" },`,
    `      { id: "todo", title: "To Do" },`,
    `      { id: "doing", title: "In Progress" },`,
    `      { id: "review", title: "For Review" },`,
    `    ].map((c) => ({`,
    `      ...c,`,
    ...(collapsible ? [`      collapsible: true,   // opt-in — a column draws no collapse control without it`] : []),
    ...(glyph ? [`      leading: <Indicator color="brand" />,   // a caller node — never aria-hidden'd`] : []),
    `      trailing: <Badge seamless shape="pill" size="sm">{counts[c.id] ?? 0}</Badge>,`,
    `    })),`,
    `  [counts]`,
    `);`,
    ``,
    `const board = useKanban({`,
    `  items: tickets,`,
    `  columns,`,
    `  getItemId: (t) => t.id,`,
    `  getColumnId: (t) => t.status,`,
    `  getItemLabel: (t) => t.title,`,
    `  card: (t) => (`,
    `    <>`,
    `      <p className="text-sm font-medium text-primary">{t.title}</p>`,
    `      <div className="flex items-center justify-between gap-2">`,
    `        <Badge size="sm">{t.tag}</Badge>`,
    `        <Avatar name={t.owner} size="xs" />`,
    `      </div>`,
    `    </>`,
    `  ),`,
    `  onMove: (move) => setTickets((rows) => applyMove(rows, move)),   // applyMove: see "A real board"`,
  ];
  if (lanes) {
    options.push(
      `  lanes: {`,
      `    lanes: [`,
      `      { id: "auth", title: "Auth squad", collapsible: true, leading: <ShieldCheckIcon /> },`,
      `      { id: "billing", title: "Billing squad", collapsible: true, leading: <CreditCardIcon /> },`,
      `    ] as const,`,
      `    getLaneId: (t) => t.squad,`,
      `  },`
    );
  }
  if (reorder) options.push(`  columnReorder: { onColumnMove },`);
  options.push(`});`);

  const props = [`aria-label="Sprint board"`, `board={board}`];
  if (size !== "md") props.push(`size="${size}"`);
  if (grip) props.push(`handle="grip"`);
  if (surface !== "outlined") props.push(`surface="${surface}"`);
  if (cardSurface !== "outlined") props.push(`cardSurface="${cardSurface}"`);
  if (loading) props.push(`loading`);

  return `${options.join("\n")}\n\n<KanbanBoard ${props.join(" ")} />`;
}

/**
 * The pipeline story's code-gen. Module-level for the same reason {@link buildBoardCode} is, and it
 * serialises the stage table the preview maps over — so the labels, the tones and the chip in the
 * snippet are the ones on screen.
 */
function buildPlainCode(surface: KanbanSurface) {
  return `const STAGES = [
  { id: "backlog", label: "New", color: "neutral" },
  { id: "todo", label: "Qualified", color: "info" },
  { id: "doing", label: "In progress", color: "brand" },
  { id: "review", label: "Won", color: "success" },
] as const;

const [tickets, setTickets] = React.useState(myTickets);

// The header draws no count of its own, and \`columns\` is an INPUT to \`useKanban\` — so the tally
// comes from \`tickets\`, never from \`board\` (it is in its temporal dead zone here).
const counts = React.useMemo(() => {
  const n = {};
  for (const t of tickets) n[t.status] = (n[t.status] ?? 0) + 1;
  return n;
}, [tickets]);

// The stage name is a Badge in \`title\` and the count a \`seamless\` one in \`trailing\`: both are
// caller nodes. \`seamless\` drops the badge's colour AND its vertical box, so the chip inherits
// the header's text colour and cannot push the header's height.
const columns = React.useMemo(
  () =>
    STAGES.map((s) => ({
      id: s.id,
      title: <Badge color={s.color} shape="pill" size="sm">{s.label}</Badge>,
      trailing: <Badge seamless shape="pill" size="sm">{counts[s.id] ?? 0}</Badge>,
    })),
  [counts]
);

const board = useKanban({
  items: tickets,
  columns,
  getItemId: (t) => t.id,
  getColumnId: (t) => t.status,
  getItemLabel: (t) => t.title,
  card: (t) => (
    <div className="flex items-center gap-2">
      <Indicator color={t.status === "doing" ? "warning" : "brand"} />
      <p className="min-w-0 flex-1 truncate text-sm text-primary">{t.title}</p>
    </div>
  ),
  onMove: (move) => setTickets((rows) => applyMove(rows, move)),   // applyMove: see "A real board"
});

{/* The panel already draws the edge, so the columns draw none — one box, not two. */}
<Card padding="md" variant="outlined">
  <KanbanBoard aria-label="Pipeline" board={board} surface="${surface}" />
</Card>`;
}

/* ── the pages's own board factory ───────────────────────────────────────── */

function richCard(t: Ticket) {
  return (
    <>
      <p className="text-sm font-medium text-primary">{t.title}</p>
      <div className="flex items-center justify-between gap-2">
        <Badge size="sm">{t.tag}</Badge>
        <div className="flex items-center gap-2 text-xs text-tertiary">
          <span>{t.due}</span>
          <Avatar name={t.owner} size="xs" />
        </div>
      </div>
    </>
  );
}

function compactCard(t: Ticket) {
  return (
    <div className="flex items-center gap-2">
      <Indicator color={t.status === "doing" ? "warning" : "brand"} />
      <p className="min-w-0 flex-1 truncate text-sm text-primary">{t.title}</p>
    </div>
  );
}

/* ── the mixed-card story's data ──────────────────────────────────────────────
 * A discriminated union rather than four optional fields, because the CARD FUNCTION branches on
 * `kind` and each member owns exactly the fields its own design reads (AGENTS §4 — the member owns
 * every behaviour derived from it). The board sees none of this: it reads `getItemLabel` and
 * nothing else, so all four shapes are the same drag item to it. */
type Work = { id: string; title: string; status: "todo" | "doing" | "review" } & (
  { kind: "bug"; severity: string; owner: string } | { kind: "task"; tag: string; owner: string } | { kind: "rollout"; progress: number } | { kind: "note" }
);

const WORK_COLUMNS = [
  { id: "todo", title: "To Do" },
  { id: "doing", title: "In Progress" },
  { id: "review", title: "For Review" },
] as const satisfies readonly KanbanColumn<Work["status"]>[];

const WORK: readonly Work[] = [
  { id: "w1", title: "Checkout 500s on retry", status: "todo", kind: "bug", severity: "P1", owner: "Ana Ko" },
  { id: "w2", title: "Move avatars to the CDN", status: "todo", kind: "task", tag: "infra", owner: "Jo Diaz" },
  { id: "w3", title: "Release notes freeze on Thursday", status: "todo", kind: "note" },
  { id: "w4", title: "Search reindex", status: "doing", kind: "rollout", progress: 62 },
  { id: "w5", title: "Timezone drift on invoices", status: "doing", kind: "bug", severity: "P2", owner: "Mia Park" },
  { id: "w6", title: "Empty states for the tree", status: "doing", kind: "task", tag: "ui", owner: "Ana Ko" },
  { id: "w7", title: "Payments v2 canary", status: "review", kind: "rollout", progress: 90 },
  { id: "w8", title: "Docs for useKanban", status: "review", kind: "task", tag: "docs", owner: "Jo Diaz" },
];

/** ONE `card()`, four shapes — every branch reads only the caller's own data. */
function mixedCard(w: Work) {
  if (w.kind === "note") return <p className="text-sm text-tertiary">{w.title}</p>;

  if (w.kind === "bug") {
    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <Badge color="error" size="sm">
            {w.severity}
          </Badge>
          <Avatar name={w.owner} size="xs" />
        </div>
        <p className="text-sm font-medium text-primary">{w.title}</p>
      </>
    );
  }

  if (w.kind === "rollout") {
    return (
      <>
        <p className="text-sm font-medium text-primary">{w.title}</p>
        <Progress aria-label={`${w.title} rollout`} size="sm" value={w.progress} valuePosition="right" />
      </>
    );
  }

  return (
    <>
      <p className="text-sm font-medium text-primary">{w.title}</p>
      <div className="flex items-center justify-between gap-2">
        <Badge size="sm">{w.tag}</Badge>
        <Avatar name={w.owner} size="xs" />
      </div>
    </>
  );
}

export function KanbanBoardPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        description="Work in flight across named stages — task boards, pipelines, review queues, intake triage. The library dictates the slot; the caller owns what a card says."
        importLine={`import { KanbanBoard, useKanban } from "jenosize-ui/kanban-board";`}
        title="Kanban board"
      />

      <KitchenSink />

      <Category description="What the board is FOR, and how it behaves under real conditions." title="Stories" />
      <HeroStory />
      <PlainSurfaceStory />
      <TwoCardDesigns />
      <MixedCardsStory />
      <NoDragStory />
      <PagingStory />
      <LanesStory />
      <CapacityStory />

      <Category description="Every size, state and declared prop — the exhaustive matrix." title="Reference" />
      <ReferenceMatrix />
    </div>
  );
}

/* ── 1 · kitchen sink ─────────────────────────────────────────────────────── */

function KitchenSink() {
  const [items, setItems] = React.useState(SEED);
  const [size, setSize] = React.useState<KanbanSize>("md");
  const [loading, setLoading] = React.useState(false);
  const [lanes, setLanes] = React.useState(false);
  const [reorder, setReorder] = React.useState(false);
  const [grip, setGrip] = React.useState(false);
  const [collapsible, setCollapsible] = React.useState(false);
  const [glyph, setGlyph] = React.useState(false);
  const [surface, setSurface] = React.useState<KanbanSurface>("outlined");
  const [cardSurface, setCardSurface] = React.useState<KanbanCardSurface>("outlined");

  const [columns, setColumns] = React.useState<readonly KanbanColumn<(typeof COLUMNS)[number]["id"]>[]>(COLUMNS);
  const onMove = React.useCallback((move: KanbanMove<(typeof COLUMNS)[number]["id"]>) => setItems((rows) => applyMove(rows, move)), []);

  /* The count chip is DERIVED, never stored: reorder state holds bare columns, and the live tally is
     mapped on top each render. Storing the node would freeze the number at whatever it was when the
     column was last dragged. */
  const counts = React.useMemo(() => tally(items), [items]);
  const withCounts = React.useMemo(
    () =>
      columns.map((c) => ({
        ...c,
        collapsible,
        leading: glyph ? <Indicator color="brand" /> : undefined,
        trailing: (
          <Badge seamless shape="pill" size="sm">
            {counts[c.id] ?? 0}
          </Badge>
        ),
      })),
    [collapsible, columns, counts, glyph]
  );

  const board = useKanban({
    items,
    columns: withCounts,
    getItemId: (t) => t.id,
    getColumnId: (t) => t.status,
    getItemLabel: (t) => t.title,
    card: richCard,
    onMove,
    lanes: lanes ? { lanes: LANES, getLaneId: (t: Ticket) => t.squad } : undefined,
    columnReorder: reorder
      ? {
          onColumnMove: (move) =>
            setColumns((current) => {
              const from = current.findIndex((c) => c.id === move.id);
              if (from === -1) return current;
              const next = [...current];
              const [moved] = next.splice(from, 1);
              if (moved) next.splice(move.index, 0, moved);
              return next;
            }),
        }
      : false,
  });

  return (
    <StoryPlayground
      bareStage
      controls={
        <div className="flex flex-col gap-4">
          <ControlSelect label="size" onChange={setSize} options={KANBAN_SIZES} value={size} />
          <ControlSelect label="surface" onChange={setSurface} options={KANBAN_SURFACES} value={surface} />
          <ControlSelect label="cardSurface" onChange={setCardSurface} options={KANBAN_CARD_SURFACES} value={cardSurface} />
          <Switch checked={loading} label="loading" onCheckedChange={setLoading} />
          <Switch checked={glyph} label="column leading glyph" onCheckedChange={setGlyph} />
          <Switch checked={collapsible} label="collapsible columns" onCheckedChange={setCollapsible} />
          <Switch checked={lanes} label="swimlanes" onCheckedChange={setLanes} />
          <Switch checked={reorder} label="column reorder" onCheckedChange={setReorder} />
          <Switch checked={grip} label={'handle="grip"'} onCheckedChange={setGrip} />
        </div>
      }
      description="Every axis at once. Drag a card, walk it with the keyboard, opt a column into collapsing, turn on lanes. Collapse one under `plain` to see the rail keep its well."
      footer={<CodeBlock code={buildBoardCode({ cardSurface, collapsible, glyph, grip, lanes, loading, reorder, size, surface })} />}
      layout="stack"
      preview={
        <KanbanBoard
          aria-label="Sprint board"
          board={board}
          cardSurface={cardSurface}
          handle={grip ? "grip" : "card"}
          loading={loading}
          size={size}
          surface={surface}
        />
      }
      title="Playground"
    />
  );
}

/* ── 2 · stories ──────────────────────────────────────────────────────────── */

function HeroStory() {
  const [items, setItems] = React.useState(SEED);
  const onMove = React.useCallback((move: KanbanMove<(typeof COLUMNS)[number]["id"]>) => setItems((rows) => applyMove(rows, move)), []);
  const board = useKanban({
    items,
    columns: COLUMNS,
    getItemId: (t) => t.id,
    getColumnId: (t) => t.status,
    getItemLabel: (t) => t.title,
    card: richCard,
    onMove,
  });

  return (
    <ExampleBlock
      code={HERO_CODE}
      description="A real sprint board. The shell — well, header, count chip, card surface, grab cursor — is the library's; every pixel inside a card is the caller's node."
      hero
      title="A real board"
    >
      <KanbanBoard aria-label="Sprint board" board={board} className="w-full" />
    </ExampleBlock>
  );
}

function PlainSurfaceStory() {
  const [items, setItems] = React.useState(SEED);
  const [surface, setSurface] = React.useState<KanbanSurface>("plain");
  const onMove = React.useCallback((move: KanbanMove<(typeof COLUMNS)[number]["id"]>) => setItems((rows) => applyMove(rows, move)), []);

  /* The count is the CALLER's, tallied off the caller's own rows — `columns` is an input to
     `useKanban`, so `board` is still in its temporal dead zone while these nodes are built. */
  const counts = React.useMemo(() => tally(items), [items]);
  const columns = React.useMemo(
    () =>
      STAGES.map((s) => ({
        id: s.id,
        title: (
          <Badge color={s.color} shape="pill" size="sm">
            {s.label}
          </Badge>
        ),
        trailing: (
          <Badge seamless shape="pill" size="sm">
            {counts[s.id] ?? 0}
          </Badge>
        ),
      })),
    [counts]
  );

  const board = useKanban({
    items,
    columns,
    getItemId: (t: Ticket) => t.id,
    getColumnId: (t: Ticket) => t.status,
    getItemLabel: (t: Ticket) => t.title,
    card: compactCard,
    onMove,
  });

  return (
    <StoryPlayground
      controls={<ControlSelect label="surface" onChange={setSurface} options={KANBAN_SURFACES} value={surface} />}
      description="A pipeline inside a panel that already has an edge. Flip to `outlined` and every column draws a second box inside the first — that is what `plain` is for. Nothing else moves: same widths, same padding, same flat cards. The stage name is a `<Badge>` in `title`, the count a `seamless` one in `trailing`; both are caller nodes, so the header says what this board needs it to say."
      footer={<CodeBlock code={buildPlainCode(surface)} />}
      layout="stack"
      preview={
        <Card className="w-full" padding="md" variant="outlined">
          <KanbanBoard aria-label="Pipeline" board={board} className="w-full" surface={surface} />
        </Card>
      }
      title="A board inside a frame"
    />
  );
}

function TwoCardDesigns() {
  const [compact, setCompact] = React.useState(false);
  const [items, setItems] = React.useState<readonly Ticket[]>(() => SEED.slice(0, 4));
  const onMove = React.useCallback((move: KanbanMove<(typeof COLUMNS)[number]["id"]>) => setItems((rows) => applyMove(rows, move)), []);
  const board = useKanban({
    items,
    columns: COLUMNS.slice(0, 3),
    getItemId: (t) => t.id,
    getColumnId: (t) => t.status,
    getItemLabel: (t) => t.title,
    card: compact ? compactCard : richCard,
    onMove,
  });

  return (
    <StoryPlayground
      bareStage
      controls={<Switch checked={compact} label="compact card" onCheckedChange={setCompact} />}
      description="The same board, the same slots, two `card()` functions. Nothing else says 'the card is yours' as fast."
      footer={<CodeBlock code={TWO_CARDS_CODE} />}
      layout="stack"
      preview={<KanbanBoard aria-label="Two card designs" board={board} />}
      title="Two card designs, one board"
    />
  );
}

function MixedCardsStory() {
  const [items, setItems] = React.useState(WORK);
  const onMove = React.useCallback((move: KanbanMove<Work["status"]>) => setItems((rows) => applyMove(rows, move)), []);
  const board = useKanban({
    items,
    columns: WORK_COLUMNS,
    getItemId: (w) => w.id,
    getColumnId: (w) => w.status,
    getItemLabel: (w) => w.title,
    card: mixedCard,
    onMove,
  });

  return (
    <ExampleBlock
      code={MIXED_CARDS_CODE}
      description="Four card designs on the board AT ONCE — a bug, a task, a rollout with a progress bar, a bare note. One `card()` branching on the caller's own `kind`; the board reads `getItemLabel` and nothing else, so drag a bug anywhere and it stays a bug."
      title="Cards that differ per item"
    >
      <KanbanBoard aria-label="Mixed work board" board={board} className="w-full" />
    </ExampleBlock>
  );
}

function NoDragStory() {
  const [opened, setOpened] = React.useState<string | null>(null);
  const [grip, setGrip] = React.useState(false);
  const board = useKanban({
    items: SEED.slice(0, 3),
    columns: COLUMNS.slice(0, 2),
    getItemId: (t) => t.id,
    getColumnId: (t) => t.status,
    getItemLabel: (t) => t.title,
    card: (t) => (
      <>
        <p className="text-sm font-medium text-primary">{t.title}</p>
        <Button onClick={() => setOpened(t.title)} size="sm" variant="secondary">
          Open ticket
        </Button>
      </>
    ),
    onMove: () => {},
  });

  return (
    <StoryPlayground
      bareStage
      controls={
        <div className="flex flex-col gap-3">
          <Switch checked={grip} label={'handle="grip"'} onCheckedChange={setGrip} />
          <p className="text-sm text-tertiary">{opened === null ? "Press a card's button — it should NOT start a drag." : `Opened: ${opened}`}</p>
        </div>
      }
      description='A card body may hold buttons, links and inputs. The default bails out of a gesture that began on one; handle="grip" moves the gesture onto a glyph instead, for a body the bail list cannot cover.'
      footer={<CodeBlock code={buildNoDragCode(grip)} />}
      layout="stack"
      preview={<KanbanBoard aria-label="Interactive card content" board={board} handle={grip ? "grip" : "card"} />}
      title="Interactive content inside a draggable"
    />
  );
}

function PagingStory() {
  /* SETTLED at rest, and that is a pixel-gate requirement rather than a style choice: the visual
     spec waits for `networkidle`, which a `setTimeout` source never satisfies, so a story that
     fetched on mount would have its screenshot catch a spinner at random. First page already here,
     loader idle, fetch only on interaction. */
  const [rows, setRows] = React.useState<readonly Ticket[]>(() => SEED.slice(0, 3).map((t) => ({ ...t, status: "todo" as const })));
  const [failNext, setFailNext] = React.useState(false);

  const board = useKanban({
    items: rows,
    columns: [{ id: "todo", title: "Queue" }] as const,
    getItemId: (t) => t.id,
    getColumnId: () => "todo" as const,
    getItemLabel: (t) => t.title,
    card: (t) => <p className="text-sm text-primary">{t.title}</p>,
    onMove: () => {},
    paging: {
      hasMore: () => rows.length < 9,
      loadMore: async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (failNext) throw new Error("network");
        setRows((current: readonly Ticket[]) => [
          ...current,
          ...Array.from({ length: 3 }, (_, i) => ({
            ...SEED[0]!,
            id: `p${current.length + i}`,
            title: `Queued item ${current.length + i + 1}`,
            status: "todo" as const,
          })),
        ]);
      },
      total: () => 9,
    },
  });

  return (
    <StoryPlayground
      bareStage
      controls={<Switch checked={failNext} label="make the next fetch fail" onCheckedChange={setFailNext} />}
      description="Per cell, and the hook holds no fetched cards. The loader is a real button, so it is both the scroll sentinel and the keyboard affordance."
      footer={<CodeBlock code={PAGING_CODE} />}
      layout="stack"
      preview={<KanbanBoard aria-label="Paged queue" board={board} />}
      title="Infinite scroll, and a failure that recovers"
    />
  );
}

function LanesStory() {
  const [items, setItems] = React.useState(SEED);
  const onMove = React.useCallback((move: KanbanMove<(typeof COLUMNS)[number]["id"]>) => setItems((rows) => applyMove(rows, move)), []);
  const board = useKanban({
    // Filtered to the three columns this story declares — a demo must not trip the library's own
    // "unknown column" tripwire, which is exactly what an unfiltered `items` would do here.
    items: items.filter((t) => t.status !== "backlog"),
    columns: COLUMNS.slice(1, 4),
    getItemId: (t) => t.id,
    getColumnId: (t) => t.status,
    getItemLabel: (t) => t.title,
    card: compactCard,
    onMove,
    lanes: { lanes: LANES, getLaneId: (t) => t.squad },
  });

  return (
    <ExampleBlock
      code={LANES_CODE}
      description="Rows crossing every column, each independently collapsible. The column headers hoist into one strip; the lane gutter stays pinned through a horizontal scroll."
      title="Swimlanes"
    >
      <KanbanBoard aria-label="Board by squad" board={board} className="w-full" />
    </ExampleBlock>
  );
}

function CapacityStory() {
  const [items, setItems] = React.useState(SEED);
  const onMove = React.useCallback((move: KanbanMove<"todo" | "doing">) => setItems((rows) => applyMove(rows, move as never)), []);

  const visible = React.useMemo(() => items.filter((t) => t.status === "todo" || t.status === "doing"), [items]);
  const counts = React.useMemo(() => {
    const n: Record<string, number> = {};
    for (const t of visible) n[t.status] = (n[t.status] ?? 0) + 1;
    return n;
  }, [visible]);

  const columns = React.useMemo(
    () =>
      (
        [
          { id: "todo", title: "To Do" },
          { id: "doing", title: "In Progress" },
        ] as const
      ).map((c) => {
        const cap = CAPACITY[c.id];
        const full = cap !== undefined && (counts[c.id] ?? 0) >= cap;
        return {
          ...c,
          trailing: (
            /* The tint is the CALLER's — `HEADER_TRAILING` sets geometry only, so a wrapper
               like this one wins. Over capacity is a STATE, not an error: amber, no `role="alert"`. */
            <span className={full ? "text-warning-primary" : undefined}>
              <Badge seamless shape="pill" size="sm">
                {cap === undefined ? (counts[c.id] ?? 0) : `${counts[c.id] ?? 0}/${cap}`}
              </Badge>
            </span>
          ),
        };
      }),
    [counts]
  );

  const board = useKanban({
    items: visible,
    columns,
    getItemId: (t) => t.id,
    getColumnId: (t) => t.status as "todo" | "doing",
    getItemLabel: (t) => t.title,
    card: compactCard,
    canMove: (m): boolean => m.from.column === m.to.column || board.columnCount(m.to.column) < (CAPACITY[m.to.column] ?? Infinity),
    onMove,
  });

  return (
    <ExampleBlock
      code={CAPACITY_CODE}
      description="`In Progress` is capped at 2 and already holds 2 — the amber `2/2` chip and the refused drop are BOTH the caller's, written against `board.columnCount`. Drag a card in: no indicator, nothing reported. Reorder WITHIN it and it works."
      title="Capacity, composed by the caller"
    >
      <KanbanBoard aria-label="Capacity-limited board" board={board} className="w-full" />
    </ExampleBlock>
  );
}

/* ── 3 · reference ────────────────────────────────────────────────────────── */

const REFERENCE_CODE = `{/* Every column-level declaration in one array:
    · \`disabled\` refuses every drop, in and out
    · \`collapsible\` is OPT-IN — without \`true\` a column draws no collapse control, and it
      ignores \`defaultCollapsedColumns\` too
    · header slots — a status glyph, a caller-composed count chip, the + and the ⋯ */}

const COLUMNS = [
  {
    id: "todo",
    title: "To Do",
    leading: <Indicator color="brand" />,
    trailing: <Badge seamless shape="pill" size="sm">4</Badge>,
    actions: {
      add: { label: "Add task", onClick: () => {} },
      menu: [{ id: "archive", label: "Archive column", onClick: () => {} }],
    },
  },
  { id: "doing", title: "In Progress", disabled: true },
  { id: "review", title: "For Review", collapsible: true },
] as const;

const board = useKanban({
  items: myTickets,   // static — the matrix never moves a card
  columns: COLUMNS,
  getItemId: (t) => t.id,
  getColumnId: (t) => t.status,
  getItemLabel: (t) => t.title,
  card: (t) => <p className="text-sm text-primary">{t.title}</p>,
  onMove: () => {},

  // a collapsible column, collapsed from the start — uncontrolled, the user can reopen it
  defaultCollapsedColumns: ["review"],
});

{/* sizes — sm (256px columns) and md (288px, default) */}
<KanbanBoard aria-label="Small" board={board} size="sm" />
<KanbanBoard aria-label="Medium" board={board} size="md" />

{/* board-level loading — skeleton cards in every column */}
<KanbanBoard aria-label="Loading" board={board} loading />

{/* surface — <Card>'s variant union, derived from it, plus "plain". Same widths, same padding
    and the same cards under every member; only a COLLAPSED column differs, because a rail
    holds no cards and its box is the only thing saying a column is folded there. Note what
    "elevated" costs: the CARDS take that member, so on an elevated column a card's fill
    equals its host's and it reads by its hairline alone. */}
<KanbanBoard aria-label="Elevated" board={board} surface="elevated" />
<KanbanBoard aria-label="Subtle" board={board} surface="subtle" />
<KanbanBoard aria-label="Plain" board={board} surface="plain" />

{/* cardSurface — the SAME union minus "plain": a card is the drag object, the drop target and
    the tab stop, so it always draws a box. It DEFAULTS to the column's member, so the shipped
    board is flat throughout and a card is separated by its 1px edge alone. Move ONE of the two
    to bring the object reading back. */}
<KanbanBoard aria-label="Raised cards" board={board} cardSurface="elevated" />
<KanbanBoard aria-label="Inset cards" board={board} cardSurface="subtle" surface="elevated" />`;

function ReferenceMatrix() {
  const base = {
    items: SEED.slice(0, 4),
    getItemId: (t: Ticket) => t.id,
    getColumnId: (t: Ticket) => t.status,
    getItemLabel: (t: Ticket) => t.title,
    card: compactCard,
    onMove: () => {},
  };

  const sm = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const md = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const loadingBoard = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const collapsed = useKanban({
    ...base,
    columns: COLUMNS.slice(0, 3).map((c) => ({ ...c, collapsible: true })),
    defaultCollapsedColumns: ["todo"],
  });
  const elevated = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const subtle = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const plain = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const cardRaised = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const cardSubtle = useKanban({ ...base, columns: COLUMNS.slice(0, 3) });
  const plainCollapsed = useKanban({
    ...base,
    columns: COLUMNS.slice(0, 3).map((c) => ({ ...c, collapsible: true })),
    defaultCollapsedColumns: ["todo"],
  });
  const chrome = useKanban({
    ...base,
    getColumnId: (t: Ticket) => (t.status === "backlog" ? "todo" : t.status) as "todo" | "doing" | "review",
    columns: [
      {
        id: "todo",
        title: "To Do",
        leading: <Indicator color="brand" />,
        trailing: (
          <Badge seamless shape="pill" size="sm">
            4
          </Badge>
        ),
        actions: { add: { label: "Add task", onClick: () => {} }, menu: [{ id: "archive", label: "Archive column", onClick: () => {} }] },
      },
      { id: "doing", title: "In Progress", disabled: true },
      { id: "review", title: "For Review", collapsible: true },
    ] as const,
  });

  return (
    <ExampleBlock
      code={REFERENCE_CODE}
      description="Every size, every column-level declaration, both board-level states, and both surface axes — the column’s and the card’s."
      title="Every size, state and declared prop"
    >
      <div className="flex w-full flex-col gap-8">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">size=&quot;sm&quot;</p>
          <KanbanBoard aria-label="Small board" board={sm} size="sm" />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">size=&quot;md&quot; (default)</p>
          <KanbanBoard aria-label="Medium board" board={md} />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">loading</p>
          <KanbanBoard aria-label="Loading board" board={loadingBoard} loading />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">collapsible=true, one collapsed from the start</p>
          <KanbanBoard aria-label="Collapsed board" board={collapsed} />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">header chrome · disabled · collapsible=true</p>
          <KanbanBoard aria-label="Header chrome board" board={chrome} />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">
            surface=&quot;elevated&quot; — Card&apos;s own default. The cards take this member too, so here they read by their hairline alone
          </p>
          <KanbanBoard aria-label="Elevated board" board={elevated} surface="elevated" />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">surface=&quot;subtle&quot; — a sunken well, the cards read as objects in it</p>
          <KanbanBoard aria-label="Subtle board" board={subtle} surface="subtle" />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">surface=&quot;plain&quot; — no well, same geometry, same flat cards</p>
          <KanbanBoard aria-label="Plain board" board={plain} surface="plain" />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">surface=&quot;plain&quot; + a collapsed column — the rail keeps its well</p>
          <KanbanBoard aria-label="Plain board with a collapsed column" board={plainCollapsed} surface="plain" />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">
            cardSurface=&quot;elevated&quot; — the step up: cards lift off a flat column, the pairing the surface table is built around
          </p>
          <KanbanBoard aria-label="Elevated-card board" board={cardRaised} cardSurface="elevated" />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-secondary">
            cardSurface=&quot;subtle&quot; on surface=&quot;elevated&quot; — the inverse pairing: the cards sink into a lifted board
          </p>
          <KanbanBoard aria-label="Subtle-card board" board={cardSubtle} cardSurface="subtle" surface="elevated" />
        </div>
        <Card padding="md" variant="subtle">
          <p className="text-sm text-tertiary">
            <strong className="text-secondary">No siblings.</strong> `KanbanBoard` has no family — the board IS the component, and every capability reaches it
            through `useKanban()`.
          </p>
        </Card>
      </div>
    </ExampleBlock>
  );
}
