import * as React from "react";

import { Avatar, Badge, Card, cn, Indicator, type ExpansionResolver, type TableColumns } from "../../src";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/**
 * ONE domain for the whole Table page.
 *
 * The page it replaced declared **eight** row types across its sections, so every block restarted
 * the reader on new data and nothing accumulated. `Member` is now a deliberate superset — enough
 * fields that a single row type can demonstrate all four filter kinds (`facet` on status/role,
 * `text` on email, `number` on seats, `dateRange` on lastActive), banded headers, pinned columns
 * and the card stack. Four smaller types survive because their SHAPE is the lesson: a tree
 * (`Dept`), a lazily-fetched tree (`TeamNode`), a detail panel (`Order`), and a list that empties
 * itself (`Approval`).
 *
 * Everything here is deterministic — the visual baselines in `tests/visual/` render this data, so
 * a random value or a live `new Date()` would make them flap.
 */

/* ───────────────────────────────────────────────────────────────── the spine */

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "Admin" | "Member" | "Viewer";
  status: "active" | "invited" | "archived";
  seats: number;
  /** GB, as a number — the column formats it, so the demo also shows why `value` exists. */
  storage: number;
  plan: "Free" | "Team" | "Business";
  /** ISO day. Raw `Date` cells render the UTC ISO day anyway (`cells.tsx`), so strings keep the
   *  demo honest about what the `dateRange` filter compares. */
  lastActive: string;
  renews: string;
}

export const STATUS_TONE = { active: "success", invited: "warning", archived: "neutral" } as const;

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

const ROLES = ["Admin", "Member", "Viewer"] as const;
const STATUSES = ["active", "invited", "archived"] as const;
const PLANS = ["Free", "Team", "Business"] as const;

/** A fixed anchor, never `Date.now()` — the visual baselines render these strings. */
const EPOCH = Date.UTC(2026, 6, 31);
const isoDay = (daysFromEpoch: number) => new Date(EPOCH + daysFromEpoch * 86_400_000).toISOString().slice(0, 10);

function makeMembers(count: number): Member[] {
  return Array.from({ length: count }, (_, i) => {
    const name = NAMES[i % NAMES.length]!;
    const first = name.split(" ", 1)[0]!.toLowerCase();
    const wave = Math.floor(i / NAMES.length);
    return {
      id: String(i + 1),
      name: wave === 0 ? name : `${name} ${wave + 1}`,
      email: `${first}${i}@untitledui.com`,
      phone: `+66 8${i % 10} ${100 + (i % 9) * 11} ${4500 + i}`,
      // Three different strides, so role/status/plan are not perfectly correlated — otherwise
      // filtering to "Admin" would silently also be filtering to "active" and the facet counts
      // would teach the wrong thing.
      role: ROLES[Math.floor(i / 2) % 3]!,
      status: STATUSES[i % 3]!,
      plan: PLANS[(i + Math.floor(i / 3)) % 3]!,
      seats: (i % 9) + 1,
      storage: Number((((i % 12) + 1) * 1.4).toFixed(2)),
      lastActive: isoDay(-i * 3),
      renews: isoDay(30 + (i % 12) * 15),
    };
  });
}

export const MEMBERS = makeMembers(48);

export const MEMBERS_3 = MEMBERS.slice(0, 3);
export const MEMBERS_5 = MEMBERS.slice(0, 5);
export const MEMBERS_8 = MEMBERS.slice(0, 8);
export const MEMBERS_10 = MEMBERS.slice(0, 10);

/** Hoisted so an "empty" toggle hands `useTable` the SAME array every render — a fresh `[]` per
 *  render rebuilds the row model on every keystroke elsewhere on the page. */
export const EMPTY_MEMBERS: Member[] = [];

/* ───────────────────────────────────────────────────────── shared cell pieces */

/** Avatar + name over email. A `cell` is data → node; this is the node. */
export function MemberIdentity({ row }: { row: Member }) {
  return (
    <span className="flex items-center gap-3">
      <Avatar size="sm" name={row.name} />
      <span className="min-w-0">
        <span className="block truncate font-medium text-primary">{row.name}</span>
        <span className="block truncate text-tertiary">{row.email}</span>
      </span>
    </span>
  );
}

export function StatusBadge({ status }: { status: Member["status"] }) {
  return (
    <Badge size="md" shape="pill" color={STATUS_TONE[status]} leading={<Indicator size="sm" color={STATUS_TONE[status]} />}>
      {status}
    </Badge>
  );
}

/** The five-column set most blocks reach for. Module-level: `flattenColumns` memoizes on identity,
 *  so an inline literal would rebuild every TanStack column def on every render. */
export type MemberKey = "name" | "status" | "role" | "email" | "seats";

export const MEMBER_COLUMNS: TableColumns<Member, MemberKey> = [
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
  { key: "role", header: "Role", sortable: true, filter: { kind: "facet", label: "Role" } },
  { key: "email", header: "Email" },
  { key: "seats", header: "Seats", sortable: true, align: "end", filter: { kind: "number", label: "Seats" } },
];

/* ───────────────────────────────────────────────────────────── a static tree */

export interface Dept {
  id: string;
  name: string;
  head: string;
  headcount: number;
  children?: Dept[];
}

export const DEPTS: Dept[] = [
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

export const DEPT_COLUMNS: TableColumns<Dept, "name" | "head" | "headcount"> = [
  { key: "name", header: "Department", width: "grow" },
  { key: "head", header: "Head" },
  { key: "headcount", header: "People", align: "end" },
];

export const deptExpansion: ExpansionResolver<Dept> = (d) => (d.children?.length ? { children: d.children } : null);

/* ─────────────────────────────────────────────────── a lazily-fetched tree */

export interface TeamNode {
  id: string;
  name: string;
  head: string;
  headcount: number;
  /** The server said this node HAS children — it did not say what they are. */
  hasChildren?: boolean;
  /** Filled in by the fetch. `undefined` = never fetched; `[]` = fetched, nothing there. */
  children?: TeamNode[];
  /** Where this branch's own fetch stands, while it has no `children` yet. */
  status?: "loading" | "error";
  /** Placeholder rows the resolver invents. They carry no data of their own. */
  placeholder?: "loading" | "error" | "empty";
  /** Which branch a placeholder belongs to — what Retry re-fetches. */
  parentId?: string;
}

/** Only the roots ship with the page; every other level arrives over the wire. */
export const TEAM_ROOTS: TeamNode[] = [
  { id: "eng", name: "Engineering", head: "Olivia Rhye", headcount: 42, hasChildren: true },
  { id: "design", name: "Design", head: "Natali Craig", headcount: 9, hasChildren: true },
  { id: "sales", name: "Sales", head: "Drew Cano", headcount: 17, hasChildren: true },
  { id: "ops", name: "Operations", head: "Candice Wu", headcount: 11 },
];

/** Stands in for the endpoint: one level per id. `sales` answers with an empty list. */
export const TEAM_SERVER: Record<string, TeamNode[]> = {
  eng: [
    { id: "eng-web", name: "Web", head: "Phoenix Baker", headcount: 18, hasChildren: true },
    { id: "eng-infra", name: "Infrastructure", head: "Koray Okumus", headcount: 24 },
  ],
  "eng-web": [{ id: "eng-web-ds", name: "Design systems", head: "Lana Steiner", headcount: 6 }],
  design: [{ id: "design-brand", name: "Brand", head: "Andi Lane", headcount: 4 }],
  sales: [],
};

/** A branch that expands into NOTHING renders as a leaf, so an unloaded node expands into one
 *  placeholder row and the first cell renders its state. Stable id — it is a React key. */
export const teamPlaceholder = (parentId: string, kind: "loading" | "error" | "empty"): TeamNode => ({
  id: `${parentId}:${kind}`,
  parentId,
  placeholder: kind,
  name: "",
  head: "",
  headcount: 0,
});

/**
 * A pure function of the ROW — the fetch's answer lands in the data, not in a cache the resolver
 * closes over. Sub-rows are derived per `rows` identity, so children that appear later must arrive
 * as NEW row data or the tree keeps rendering the answer the resolver first gave.
 */
export const teamExpansion: ExpansionResolver<TeamNode> = (node) => {
  if (!node.hasChildren) return null;
  if (node.children) return { children: node.children.length > 0 ? node.children : [teamPlaceholder(node.id, "empty")] };
  return { children: [teamPlaceholder(node.id, node.status === "error" ? "error" : "loading")] };
};

/** Replace one node anywhere in the tree — a fetch's answer is a change to your data. */
export function patchTeam(nodes: readonly TeamNode[], id: string, patch: Partial<TeamNode>): TeamNode[] {
  return nodes.map((node) => {
    if (node.id === id) return { ...node, ...patch };
    return node.children ? { ...node, children: patchTeam(node.children, id, patch) } : node;
  });
}

/** The node behind a row id, at any depth. */
export function findTeam(nodes: readonly TeamNode[], id: string): TeamNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const hit = node.children ? findTeam(node.children, id) : undefined;
    if (hit) return hit;
  }
  return undefined;
}

/** Every branch that has answered — the readout, and what makes a re-open free. */
export function countFetched(nodes: readonly TeamNode[]): number {
  let total = 0;
  for (const node of nodes) {
    if (node.children) total += 1 + countFetched(node.children);
  }
  return total;
}

export function countLoading(nodes: readonly TeamNode[]): number {
  let total = 0;
  for (const node of nodes) {
    if (node.status === "loading") total += 1;
    if (node.children) total += countLoading(node.children);
  }
  return total;
}

/* ──────────────────────────────────────────────── orders (the detail panel) */

export interface Order {
  id: string;
  ref: string;
  customer: string;
  total: number;
}

export const ORDERS: Order[] = [
  { id: "o1", ref: "#3021", customer: "Olivia Rhye", total: 248 },
  { id: "o2", ref: "#3022", customer: "Phoenix Baker", total: 1290 },
];

export const ORDER_COLUMNS: TableColumns<Order, "ref" | "customer" | "total"> = [
  { key: "ref", header: "Order" },
  { key: "customer", header: "Customer", width: "grow" },
  { key: "total", header: "Total", align: "end", cell: (o) => `$${o.total.toLocaleString("en-US")}`, value: (o) => o.total },
];

export interface OrderLine {
  sku: string;
  label: string;
  qty: number;
  price: number;
}

export const ORDER_LINES: Record<string, OrderLine[]> = {
  o1: [
    { sku: "TS-014", label: "Cotton tee", qty: 2, price: 39 },
    { sku: "HD-002", label: "Hoodie", qty: 1, price: 170 },
  ],
  o2: [
    { sku: "JK-100", label: "Field jacket", qty: 1, price: 890 },
    { sku: "BG-021", label: "Weekender", qty: 2, price: 200 },
  ],
};

/* ──────────────────────────────────────────── approvals (a list that empties) */

export interface Approval {
  id: string;
  who: string;
  kind: string;
  detail: string;
}

export const APPROVAL_SEED: Approval[] = [
  { id: "a1", who: "Olivia Rhye", kind: "Annual leave", detail: "12–16 Aug · 5 days" },
  { id: "a2", who: "Phoenix Baker", kind: "Overtime", detail: "2 Aug · 3 hours" },
  { id: "a3", who: "Lana Steiner", kind: "Expense", detail: "28 Jul · ฿4,200" },
];

export const APPROVAL_COLUMNS: TableColumns<Approval, "who" | "kind" | "detail"> = [
  { key: "who", header: "Requester", width: "grow" },
  { key: "kind", header: "Type" },
  { key: "detail", header: "Detail" },
];

/* ─────────────────────────────────────────────────────── shared page pieces */

/**
 * This page's stage geometry, bound once so every block below stays consistent.
 *
 * `layout="stack"` is not cosmetic: a table is the widest thing the library ships, and the default
 * side-column stage leaves it ~490px — which is not enough to show a banded header, a pinned edge
 * or a horizontal scroller. Controls above, table full width.
 */
export function TableStory({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return (
    <StoryPlaygroundBase
      layout="stack"
      controlsClassName="grid grid-cols-2 items-end gap-4 sm:grid-cols-4"
      bareStage
      stageClassName={stageClassName}
      {...props}
    />
  );
}

/** A labelled number beside a live demo — "what the engine thinks right now". */
export function Readout({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-center justify-between gap-3 rounded-lg bg-tertiary px-3 py-2">
      <span className="text-tertiary">{label}</span>
      <span className="font-medium text-primary tabular-nums">{value}</span>
    </span>
  );
}

/** A one-line note under a preview, for the sentence that explains what just happened. */
export function Note({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-sm text-tertiary", className)}>{children}</p>;
}

/** Inline code inside prose. Spelled once here because the page needs it ~40 times. */
export function C({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-tertiary px-1 font-mono text-[0.9em]">{children}</code>;
}

/** A short "why" aside: a titled, muted card that is not a demo stage. */
export function Aside({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card variant="subtle" padding="md" className="flex flex-col gap-1.5">
      <p className="text-sm font-semibold text-primary">{title}</p>
      <div className="flex flex-col gap-2 text-sm text-tertiary">{children}</div>
    </Card>
  );
}
