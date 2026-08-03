import type { SemanticColor } from "../../lib/color";
import type { OverflowMode } from "../../lib/overflow";
import type * as React from "react";

/* ────────────────────────────────────────────────────────────────────────────
 * The Table vocabulary.
 *
 * A table breaks the `options` premise the other data-first controls share: its rows are the
 * CALLER'S OWN domain objects (an Invoice, a User, a Department), which have no `value`/`label`
 * and cannot be reduced to `Option`s without authoring the data twice. So the enumerable thing is
 * not the row set — it is the COLUMN set, and the data channel is `columns` ＋ `rows`.
 *
 * A column's `cell` is a function of DATA → NODE. That is not a re-opened compound: it decides
 * what a cell SAYS, never how the table is BUILT (no row/cell/header/body part is public and
 * there is no `children`). It is the same category `TabItem.content` already occupies.
 * Full reasoning: `docs/api-policy.md` § the `columns` carve-out.
 * ──────────────────────────────────────────────────────────────────────────── */

/** Which edge a cell's content sits against. `end` is for QUANTITIES — counts, hours, money,
 *  averages — so it also applies `tabular-nums`; figures that stack must line up digit-for-digit.
 *  It is deliberately not a general "text-align" prop: centring a column is never the right call. */
export type ColumnAlign = "start" | "end";

/** Which edge a column freezes against while the table scrolls horizontally. */
export type ColumnPin = "start" | "end";

export type SortDirection = "asc" | "desc";

/** The whole sort state — one column at a time. Multi-column sort is deliberately not offered:
 *  it needs a priority UI no table of this size has ever earned. */
export interface TableSort<K extends string = string> {
  key: K;
  dir: SortDirection;
}

/* ─────────────────────────────────────────────────────────── filters (on the column) */

/** A multi-select over the distinct values in this column. Options and their COUNTS are derived
 *  from the live rows when `options` is omitted, and the counts reflect the OTHER active filters
 *  (so they tell you what would happen if you picked one, not what already happened). */
export interface FacetFilter<Row> {
  kind: "facet";
  /** Trigger label. Falls back to the column's `header` when it is a string. */
  label?: string;
  /** Fixed option set. Omit to derive from the rows. */
  options?: readonly { value: string; label?: React.ReactNode }[];
  /** For array-valued cells (a user in several teams). Falls back to the column's `value`/`key`. */
  getValue?: (row: Row) => string | readonly string[] | null | undefined;
}

export interface TextFilter {
  kind: "text";
  label?: string;
}

export interface NumberFilter {
  kind: "number";
  label?: string;
}

export interface DateRangeFilter {
  kind: "dateRange";
  label?: string;
}

export type ColumnFilter<Row> = FacetFilter<Row> | TextFilter | NumberFilter | DateRangeFilter;

/** The runtime value a filter control holds, discriminated the same way as its declaration. */
export type FilterValue =
  | { kind: "facet"; values: readonly string[] }
  | { kind: "text"; value: string }
  | { kind: "number"; min?: number; max?: number }
  | { kind: "dateRange"; from?: string; to?: string };

/** One removable chip in the filter strip. */
export interface ActiveFilter<K extends string = string> {
  key: K;
  label: string;
  /** What the chip reads — "Status: Active, Invited". */
  display: string;
  /** Removes just this filter. */
  clear: () => void;
}

/* ─────────────────────────────────────────────────────────────────────── columns */

/** How a column behaves in `responsive="cards"` mode.
 *  - `primary` — promoted into the card's title row (the name/avatar cell, typically)
 *  - `normal`  — a label/value pair in the card body (default)
 *  - `hidden`  — dropped from cards only; still rendered in the table */
export type CardPriority = "primary" | "normal" | "hidden";

export interface TableColumn<Row, K extends string = string> {
  /** Stable identity. Also the property read from the row when `cell`/`value` are omitted. */
  key: K;
  /** Header content. A string also becomes the facet-filter label and the card-mode label. */
  header?: React.ReactNode;
  /** A help icon + Tooltip beside the header label. */
  tooltip?: string;

  /** Renders the cell. Omit and the raw `row[key]` is stringified. */
  cell?: (row: Row) => React.ReactNode;
  /**
   * The sort / search / filter key. Required whenever `cell` renders something non-primitive:
   * sorting a column of `<Badge>`s by its rendered node is meaningless, so the column has to say
   * what it is really ordered by. Omit and `row[key]` is used.
   */
  value?: (row: Row) => string | number | boolean | Date | null | undefined;

  sortable?: boolean;
  align?: ColumnAlign;
  pin?: ColumnPin;
  /** How the cell's content behaves when it is wider than the column. Defaults to `truncate`. */
  overflow?: OverflowMode;

  /** Fixed width in CSS pixels. Required for a pinned column — `sticky` offsets cannot be
   *  computed from an `auto` width. */
  width?: number;
  /** Takes the remaining horizontal space. At most one column per table. */
  grow?: boolean;

  /** Starts hidden; the user can still reveal it from the column-visibility menu. */
  defaultHidden?: boolean;
  /** `false` keeps the column out of the visibility menu entirely. Default `true`. */
  hideable?: boolean;

  filter?: ColumnFilter<Row>;
  cardPriority?: CardPriority;
}

/**
 * A banded header — one `<th colSpan>` spanning several leaf columns.
 *
 * Exactly ONE level: a group may not contain another group. That is enforced by the type rather
 * than a warning, because arbitrarily deep bands are a different feature (a pivot table) wearing
 * this one's clothes.
 */
export interface TableColumnGroup<Row, K extends string = string> {
  header: React.ReactNode;
  columns: readonly TableColumn<Row, K>[];
}

export type TableColumns<Row, K extends string = string> = readonly (TableColumn<Row, K> | TableColumnGroup<Row, K>)[];

/** Narrow a banded group. */
export function isColumnGroup<Row, K extends string>(entry: TableColumn<Row, K> | TableColumnGroup<Row, K>): entry is TableColumnGroup<Row, K> {
  return "columns" in entry && Array.isArray((entry as TableColumnGroup<Row, K>).columns);
}

/** Flatten `columns` to its leaves, in visual order. Bands contribute their children. */
export function flattenColumns<Row, K extends string>(columns: TableColumns<Row, K>): TableColumn<Row, K>[] {
  const out: TableColumn<Row, K>[] = [];
  for (const entry of columns) {
    if (isColumnGroup(entry)) out.push(...entry.columns);
    else out.push(entry);
  }
  return out;
}

/** Whether ANY entry is a band — i.e. whether the header needs two rows. */
export function hasColumnGroups<Row, K extends string>(columns: TableColumns<Row, K>): boolean {
  return columns.some((entry) => isColumnGroup(entry));
}

/* ──────────────────────────────────────────────────────────────────── expansion */

/**
 * What a row expands INTO — a tree branch or a detail panel, never both.
 *
 * The `never` members are load-bearing: excess-property checking rejects
 * `{ children: […], detail: <X/> }` at the call site, so the contradiction is UNREPRESENTABLE
 * rather than merely dev-warned. A warning is not a guarantee (AGENTS §4).
 */
export type RowExpansion<Row> = { children: readonly Row[]; detail?: never } | { detail: React.ReactNode; children?: never };

/** Called per row. `null`/`undefined` means "leaf" — no chevron, not expandable. */
export type ExpansionResolver<Row> = (row: Row) => RowExpansion<Row> | null | undefined;

/* The `never` members that make the union safe also defeat `in`-narrowing (both branches carry
 * both keys, one as `never`), so both render paths read the result through these two accessors
 * instead of re-deriving the narrowing — and can't disagree about what counts as a branch. */

/** The child rows of a tree branch, or `null` for a detail row / leaf. */
export function expansionChildren<Row>(result: RowExpansion<Row> | null | undefined): readonly Row[] | null {
  if (!result || !("children" in result)) return null;
  const children = result.children;
  return children && children.length > 0 ? children : null;
}

/** The detail panel of a row, or `null` for a tree branch / leaf. */
export function expansionDetail<Row>(result: RowExpansion<Row> | null | undefined): React.ReactNode | null {
  if (!result || !("detail" in result)) return null;
  return result.detail ?? null;
}

/* ─────────────────────────────────────────────────────────────────── row actions */

export interface RowAction {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  /** Tints the control — `error` for a destructive action. */
  tone?: SemanticColor;
  disabled?: boolean;
  /** Routes the action through a confirmation dialog before `onClick` fires. */
  confirm?: {
    title: string;
    description?: string;
    confirmLabel?: string;
  };
}

export interface RowActions<Row> {
  /** `icons` — icon buttons with tooltips · `links` — inline link buttons · `menu` — a dots menu. */
  variant?: "icons" | "links" | "menu";
  items: (row: Row) => readonly RowAction[];
  /** Past this many, the tail collapses into a menu. Ignored when `variant` is `menu`. */
  max?: number;
}

/* ────────────────────────────────────────────────────────────────── bulk actions */

export interface BulkAction {
  label: string;
  icon?: React.ReactNode;
  tone?: SemanticColor;
  onClick: (ids: ReadonlySet<string>) => void;
  /** Routes the action through the same confirmation dialog a `RowAction` uses. */
  confirm?: {
    title: string;
    description?: string;
    confirmLabel?: string;
  };
}

/* ──────────────────────────────────────────────────────────────────── toolbar */

export interface TableToolbar {
  /** A search box filtering across every column that has a `value`/`key` yielding text. */
  search?: boolean | { placeholder?: string; label?: string };
  /** The "Columns" dropdown. */
  columnVisibility?: boolean;
  /** Trailing free slot — Export, New… */
  actions?: React.ReactNode;
}
