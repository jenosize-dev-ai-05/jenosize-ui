import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const KANBAN_BOARD_LABELS = {
  expandColumn: "Expand column",
  collapseColumn: "Collapse column",
  /** The per-column overflow menu's trigger tooltip. */
  columnActions: "Column actions",
  /** The fallback behind a column's own `emptyMessage`. */
  emptyColumn: "Nothing here yet",
  loadMore: "Load more",
  loading: "Loading…",
  loadFailed: "Couldn't load — retry",

  /* ── the keyboard drag's live region ───────────────────────────────── */
  grabbed: (ctx: { label: string }) => `${ctx.label} grabbed. Use arrow keys to move, space to drop, escape to cancel.`,
  /**
   * The cursor's position, as a FRAGMENT composed into three other messages.
   *
   * It stays a separate key precisely because it is a fragment: a translation that reorders
   * "lane, column, position N of M" cannot do so if the phrase is baked into its three callers.
   * The ctx carries already-resolved display titles, never board internals.
   */
  positionText: (ctx: { lane?: string; column: string; index: number; total: number }) =>
    `${ctx.lane == null ? "" : `${ctx.lane}, `}${ctx.column}, position ${ctx.index} of ${ctx.total}`,
  position: (ctx: { label: string; position: string }) => `${ctx.label}, ${ctx.position}.`,
  dropped: (ctx: { label: string; position: string }) => `${ctx.label} dropped in ${ctx.position}.`,
  cancelled: (ctx: { label: string; column: string }) => `Move cancelled. ${ctx.label} returned to ${ctx.column}.`,
  /** The COLUMN reorder (Alt+←/→ on a header), announced through the same one status region. */
  columnMoved: (ctx: { column: string; index: number; total: number }) => `${ctx.column} moved to position ${ctx.index} of ${ctx.total}.`,
  /**
   * Every card's `aria-describedby` — the longest single sentence the board speaks, and the last one
   * still hard-coded. It hid in a module `const`, which is a shape no gate rule matches, behind a
   * `sr-only` the line-scoped `sr-only` rule could not see across.
   */
  grabHint: "Press space or enter to pick this card up, then use the arrow keys to move it.",
  /**
   * `aria-roledescription` — spoken IN PLACE OF the role, so an untranslated value leaves a screen
   * reader with no fallback at all. Three of them, and the gate had no rule for the attribute.
   */
  roleBoard: "board",
  roleColumn: "draggable column",
  roleCard: "draggable card",
} satisfies LabelTable;

export type KanbanBoardLabels = LabelOverrides<typeof KANBAN_BOARD_LABELS>;
