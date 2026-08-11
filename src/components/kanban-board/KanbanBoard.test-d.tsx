/* Type-level probes for the board's generics. Checked by `pnpm typecheck`, not run by vitest (the
 * `include` glob is `*.test.{ts,tsx}`, which this deliberately does not match).
 *
 * Every `@ts-expect-error` here MUST error. If a guarantee regresses, the unused-directive check
 * turns the silent loss into a build failure — that is the whole point of the file. It also holds
 * the line `state:check` cannot see: that gate compares TOP-LEVEL prop names, so a second data
 * channel hidden inside a nested config object is invisible to it and visible here. */

import { KanbanBoard } from "./KanbanBoard";
import { useKanban } from "./use-kanban";

import type { KanbanColumn, KanbanLane } from "./columns";
import type { UseKanbanResult } from "./use-kanban";

interface Ticket {
  id: string;
  title: string;
  status: "todo" | "doing" | "done";
  squad: "auth" | "billing";
}

const items: readonly Ticket[] = [];

/* A literal column table — this is what makes the probes below bite. The `const` type parameter on
 * `useKanban` is what preserves the ids as a union; no `as const` is required at the CALL SITE, but
 * a table declared separately needs one or its `id` widens to `string` before inference ever runs. */
const columns = [
  { id: "todo", title: "To Do" },
  { id: "doing", title: "In Progress" },
  { id: "done", title: "Done" },
] as const satisfies readonly KanbanColumn<string>[];

const lanes = [
  { id: "auth", title: "Auth" },
  { id: "billing", title: "Billing" },
] as const satisfies readonly KanbanLane<string>[];

const base = {
  items,
  columns,
  getItemId: (t: Ticket) => t.id,
  getItemLabel: (t: Ticket) => t.title,
  card: (t: Ticket) => t.title,
  onMove: () => {},
};

export function HookProbes() {
  // ── 1 · `getColumnId` is checked against the DECLARED columns ─────────────
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status });

  useKanban({
    ...base,
    // @ts-expect-error — "archived" is not a declared column id
    getColumnId: () => "archived",
  });

  // ── 2 · the literal union survives; a widened annotation degrades it ──────
  const board = useKanban({ ...base, getColumnId: (t: Ticket) => t.status });
  const surviving: "todo" | "doing" | "done" = board.columns[0]!.id;
  void surviving;

  // A column table annotated `KanbanColumn<string>[]` genuinely widens `Col` to `string`, which is
  // the documented cost of a loose annotation — asserted so the degradation stays visible.
  const widened: readonly KanbanColumn<string>[] = columns;
  const loose = useKanban({ ...base, columns: widened, getColumnId: (t: Ticket) => t.status });
  const widenedId: string = loose.columns[0]!.id;
  void widenedId;

  // ── 3 · every collapse channel is keyed to the same union ─────────────────
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, defaultCollapsedColumns: ["todo"] });
  // @ts-expect-error — "nope" is not a declared column id
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, defaultCollapsedColumns: ["nope"] });
  // @ts-expect-error — NoInfer keeps a controlled Set from widening `Col` instead of erroring
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, collapsedColumns: new Set(["nope"]) });

  // ── 4 · `lanes` — both fields required, so `{}` is rejected on its own ────
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, lanes: { lanes, getLaneId: (t: Ticket) => t.squad } });
  // @ts-expect-error — an empty config is not "on with defaults"; both fields are required
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, lanes: {} });
  useKanban({
    ...base,
    getColumnId: (t: Ticket) => t.status,
    // @ts-expect-error — "ops" is not a declared lane id
    lanes: { lanes, getLaneId: () => "ops" },
  });

  // ── 5 · `columnReorder` — `onColumnMove` is required ─────────────────────
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, columnReorder: { onColumnMove: () => {} } });
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, columnReorder: false });
  // @ts-expect-error — `onColumnMove` is required
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, columnReorder: {} });

  // ── 6 · `paging` — `hasMore` AND `loadMore` are required ─────────────────
  useKanban({
    ...base,
    getColumnId: (t: Ticket) => t.status,
    paging: { hasMore: () => false, loadMore: async () => {} },
  });
  // @ts-expect-error — both fields are required
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, paging: {} });
  // @ts-expect-error — `loadMore` is required
  useKanban({ ...base, getColumnId: (t: Ticket) => t.status, paging: { hasMore: () => false } });

  // ── 7 · the two required accessors the thesis rests on ───────────────────
  // @ts-expect-error — `card` is required; a board has no metadata vocabulary to fall back on
  useKanban({ items, columns, getItemId: (t: Ticket) => t.id, getItemLabel: (t: Ticket) => t.title, getColumnId: (t: Ticket) => t.status, onMove: () => {} });
  // @ts-expect-error — `getItemLabel` is required; it is the one string the library reads
  useKanban({ items, columns, getItemId: (t: Ticket) => t.id, card: (t: Ticket) => t.title, getColumnId: (t: Ticket) => t.status, onMove: () => {} });

  return null;
}

/* ── the VIEW's surface prop ─────────────────────────────────────────────────
 *
 * ONE boolean, where there used to be two unions (`surface` over
 * `elevated | outlined | subtle | plain`, and `cardSurface` over the first three). The column's box
 * is now fixed and `bordered` only says whether it is drawn; the CARD's box has no prop at all,
 * because a card IS the drag object and one with no box would be a `cursor-grab` on a shape nothing
 * paints. That exclusion needed a type when it was a member; now it is unspellable by construction. */
export function ViewProbes(board: UseKanbanResult<Ticket, "todo" | "doing" | "done", "auth" | "billing">) {
  <KanbanBoard aria-label="Board" board={board} bordered />;
  <KanbanBoard aria-label="Board" board={board} bordered={false} />;
  // @ts-expect-error — the column's box is fixed; `bordered` is a switch, not a variant
  <KanbanBoard aria-label="Board" board={board} bordered="plain" />;
  // @ts-expect-error — the fused surface prop is gone; lift the <Card> around the board instead
  <KanbanBoard aria-label="Board" board={board} surface="elevated" />;
  // @ts-expect-error — the card's box is not configurable
  <KanbanBoard aria-label="Board" board={board} cardSurface="elevated" />;

  return null;
}
