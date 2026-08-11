import type { LabelOverrides, LabelReader, LabelTable } from "../../lib/labels";

/**
 * One scope for the whole table family — `Table.tsx`, `cells.tsx`, `toolbar.tsx` and `cards.tsx`.
 * `<Table>` resolves it once and threads the reader down as a prop, so an override lands everywhere
 * at once and the sub-files never re-resolve (there is no table context to hang it on).
 */
export const TABLE_LABELS = {
  /* ── structural chrome ─────────────────────────────────────────────── */
  selectAll: "Select all rows on this page",
  selectRow: "Select row",
  /** The selection column's header, visually hidden. */
  selectColumn: "Select",
  /** The expansion column's header, visually hidden. */
  expandColumn: "Expand",
  /** The row-actions column's header, visually hidden. */
  actionsColumn: "Actions",
  expandRow: "Expand row",
  collapseRow: "Collapse row",
  /** A column header's help tooltip trigger. */
  columnInfo: (ctx: { header: string }) => `About ${ctx.header}`,
  /** The column-visibility trigger in the toolbar. */
  columns: "Columns",
  /** The fallback name for a row-action slot that brought none. */
  rowActions: "Row actions",
  /** The confirmation dialog's DISMISS button. Its sibling `confirmLabel` is per action (the verb
   *  belongs to the deed — "Delete", "Revoke"), but "stop" is one word for the whole app, so it
   *  lives here and a per-action `cancelLabel` still wins. */
  cancel: "Cancel",

  /* ── empty & error states ──────────────────────────────────────────── */
  emptyTitle: "Nothing here yet",
  emptyDescription: "Rows will appear here once there is data.",
  emptyFilteredTitle: "No matching results",
  emptyFilteredDescription: "Try a different search, or clear the filters to see everything.",
  /** The filtered-empty description when a SEARCH is what emptied it — the query is quoted back. */
  emptySearch: (ctx: { query: string }) => `Your search “${ctx.query}” did not match any rows. Try a different search, or clear the filters.`,
  clearFilters: "Clear filters",
  errorDescription: "The data could not be loaded.",
  errorRetry: "Try again",

  /* ── toolbar ───────────────────────────────────────────────────────── */
  /** Default behind `search.placeholder` / `search.label`. */
  search: "Search",
  /** LIVE REGION. The English default owns its own plural branch — a language with three forms
   *  owns the whole function, and `Intl.PluralRules` belongs to the app. */
  selectionCount: (ctx: { count: number }) => `${ctx.count} ${ctx.count === 1 ? "row" : "rows"} selected`,
  /** LIVE REGION, announced only after a selection has been made and then cleared. */
  selectionCleared: "No rows selected",
  removeFilter: (ctx: { label: string }) => `Remove ${ctx.label} filter`,
  filterMin: (ctx: { label: string }) => `${ctx.label} minimum`,
  filterMax: (ctx: { label: string }) => `${ctx.label} maximum`,
  /**
   * The SIGHTED half of those same two inputs. They were the tell that the gate had no
   * `placeholder` rule: both `aria-label`s above went through this table while the placeholder a
   * sighted user actually reads sat beside them as a literal.
   */
  filterMinPlaceholder: "Min",
  filterMaxPlaceholder: "Max",
  filterFrom: (ctx: { label: string }) => `${ctx.label} from`,
  filterTo: (ctx: { label: string }) => `${ctx.label} to`,

  /* ── responsive card mode ──────────────────────────────────────────── */
  sortBy: "Sort by",
  /** The "no sort" option in the card-mode sort select. */
  sortNone: "None",
} satisfies LabelTable;

export type TableLabels = LabelOverrides<typeof TABLE_LABELS>;

/** The resolved reader, threaded from `<Table>` into `cells` / `toolbar` / `cards` — this family
 *  has no context of its own, so the copy travels the same way the columns do: as a prop. */
export type TableLabelReader = LabelReader<typeof TABLE_LABELS>;
