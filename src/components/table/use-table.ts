import {
  getCoreRowModel,
  getExpandedRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type ExpandedState,
  type FilterFn,
  type SortingState,
} from "@tanstack/react-table";
import * as React from "react";

import { devWarn, warnPositiveInt } from "../../lib/dev-warn";

import { expansionChildren, flattenColumns, type ActiveFilter, type ExpansionResolver, type FilterValue, type TableColumns, type TableSort } from "./columns";

/* ────────────────────────────────────────────────────────────────────────────
 * useTable — the state layer.
 *
 * TanStack Table is the engine, and it is COMPLETELY hidden: no `ColumnDef`, `Row<T>`,
 * `flexRender`, `SortingState` or `get*RowModel` appears in anything this module exports. That is
 * the same contract `src/form/` holds with react-hook-form — `useForm` is ours, RHF is an
 * implementation detail. Anything TanStack-shaped that escapes this file is a bug.
 *
 * The reason this hook exists at all is the INVARIANTS. Every real table hits the same set of
 * bugs — you filter to three rows while stranded on page seven and get a blank table; you select
 * rows, change the filter, and act on ids that are no longer visible. Those are not the caller's
 * problem to re-solve per table, so they live here and are unit-tested without rendering:
 *
 *   1. filter / query / pageSize change  → page resets to 1
 *   2. sort change                       → page is PRESERVED (you are re-ordering, not re-scoping)
 *   3. the filtered set shrinks          → page clamps into range, floor 1 (never 0, never blank)
 *   4. page / filter / query change      → selection clears
 *   5. "select all" on a page means THAT PAGE, with an explicit escalation to the whole filtered set
 * ──────────────────────────────────────────────────────────────────────────── */

/** How a table gets its data. `client` sorts/filters/paginates in the browser; `manual` renders
 *  exactly the rows it is given and only EMITS the intent, for a server-side backend. */
export interface UseTableOptions<Row, K extends string = string> {
  rows: readonly Row[];
  columns: TableColumns<Row, K>;
  getRowId: (row: Row) => string;

  /** Server mode: we apply nothing, you receive `onSortChange`/`onPageChange`/… and re-fetch. */
  manual?: boolean;
  /** Total rows behind a `manual` table, for the page count. Ignored when client-side. */
  rowCount?: number;

  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (size: number) => void;

  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Omit pagination entirely — every filtered row renders. */
  paginate?: boolean;

  sort?: NoInfer<TableSort<K>> | null;
  defaultSort?: NoInfer<TableSort<K>>;
  onSortChange?: (sort: TableSort<K> | null) => void;

  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;

  selectedRows?: ReadonlySet<string> | readonly string[];
  defaultSelectedRows?: readonly string[];
  onSelectionChange?: (ids: ReadonlySet<string>) => void;
  /**
   * Rows the caller renders as non-interactive. Selection must agree with the UI: without this the
   * per-row checkbox rendered `disabled` while select-all added the id anyway, so a bulk action
   * received rows the table had shown as untouchable.
   */
  disabledRows?: (row: Row) => boolean;

  expansion?: ExpansionResolver<Row>;
  defaultExpanded?: readonly string[];
  expanded?: ReadonlySet<string> | readonly string[];
  onExpandedChange?: (ids: ReadonlySet<string>) => void;
}

/** Where the current selection sits relative to the data — drives the "Select all N" escalation. */
export type SelectionState = "none" | "some" | "page" | "all";

export interface UseTableResult<Row, K extends string = string> {
  /** The rows to render: filtered, sorted, and paginated (client mode) or verbatim (manual). */
  rows: readonly Row[];
  /** Rows after filtering, BEFORE pagination. The number a "Select all N" link quotes. */
  filteredRows: readonly Row[];
  /** `filteredRows.length`, or `rowCount` in manual mode. */
  totalRows: number;

  query: string;
  setQuery: (query: string) => void;

  filters: Readonly<Partial<Record<K, FilterValue>>>;
  setFilter: (key: K, value: FilterValue | null) => void;
  clearFilters: () => void;
  activeFilters: readonly ActiveFilter<K>[];
  /** `true` when a query or any filter is narrowing the set — an empty table then means
   *  "nothing matched", which is a different message from "there is no data". */
  isFiltered: boolean;
  /** Distinct values + live counts for a facet column, reflecting the OTHER active filters. */
  facetCounts: (key: K) => Map<string, number>;

  sort: TableSort<K> | null;
  setSort: (sort: TableSort<K> | null) => void;
  /** asc → desc → none, the cycle a header click walks. */
  toggleSort: (key: K) => void;

  page: number;
  pageCount: number;
  pageSize: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;

  selection: ReadonlySet<string>;
  selectionState: SelectionState;
  toggleRow: (id: string) => void;
  /** Replace the whole selection with one row — what `selection="single"` commits. */
  selectOnly: (id: string) => void;
  /** Select-all for the visible page. */
  togglePage: () => void;
  /** Escalate to every filtered row. */
  selectAll: () => void;
  clearSelection: () => void;

  expanded: ReadonlySet<string>;
  toggleExpanded: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;

  columnVisibility: Readonly<Record<string, boolean>>;
  toggleColumn: (key: K) => void;
  setColumnVisible: (key: K, visible: boolean) => void;

  /* ── the config, echoed back ──────────────────────────────────────────────────
   * `<Table>` renders from the instance and NOTHING else (docs/api-policy.md § one state owner), so
   * everything the view needs about the data has to be reachable from here. These four are not
   * state — they are what the engine was built from, handed on so the renderer reads the SAME
   * column set that sorts and filters, and so a second `getRowId` can never disagree with the one
   * driving selection. */

  /** The column set this engine was built from. */
  columns: TableColumns<Row, K>;
  expansion?: ExpansionResolver<Row>;
  disabledRows?: (row: Row) => boolean;
  /** Row identity, threaded through so the renderer never re-derives it. */
  getRowId: (row: Row) => string;

  /**
   * Does any SOURCE row have children? That is the difference between a tree and a table with
   * detail panels, and it decides where the disclosure lives.
   *
   * Derived from the rows the engine was GIVEN, never from the rendered page: computed from the
   * visible slice, a filter or a page turn that happened to hide every branch would move the twisty
   * into a different column mid-session.
   */
  isTree: boolean;
  /** Depth of a row in a tree (0 for roots). Empty unless `expansion` yields `children`. */
  rowDepth: ReadonlyMap<string, number>;
}

const toSet = (v: ReadonlySet<string> | readonly string[] | undefined): ReadonlySet<string> | undefined =>
  v === undefined ? undefined : v instanceof Set ? v : new Set(v as readonly string[]);

const EMPTY_SET: ReadonlySet<string> = new Set<string>();

/** A cell's raw comparable value: the column's `value` fn, else `row[key]`. */
function readValue<Row, K extends string>(column: { key: K; value?: (row: Row) => unknown }, row: Row): unknown {
  if (column.value) return column.value(row);
  return (row as Record<string, unknown>)[column.key];
}

/** Stringify for search / facet matching. Dates compare as ISO so lexical order is chronological. */
function asText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/** The only shape our filter fns need from a TanStack row — declared structurally so the fns stay
 *  free of the engine's generics (they are cast to `FilterFn<Row>` at the single use site below). */
interface FilterRow {
  getValue: (columnId: string) => unknown;
}

/** Does `raw` — a facet value, which may be a single value or an array of members — match any of
 *  the picked chips? Takes the VALUE rather than a row, because the facet values no longer live on
 *  `row.getValue` (see `getUniqueValues` in the column defs below). */
const facetMatches = (raw: unknown, filterValue: unknown): boolean => {
  const wanted = filterValue as readonly string[] | undefined;
  if (!wanted || wanted.length === 0) return true;
  // An array-valued cell (a user in several teams) matches if ANY member was picked.
  if (Array.isArray(raw)) return raw.some((v) => wanted.includes(asText(v)));
  return wanted.includes(asText(raw));
};

const textFilterFn = (row: FilterRow, columnId: string, filterValue: unknown): boolean => {
  const needle = String(filterValue ?? "").toLowerCase();
  if (!needle) return true;
  return asText(row.getValue(columnId)).toLowerCase().includes(needle);
};

const numberFilterFn = (row: FilterRow, columnId: string, filterValue: unknown): boolean => {
  const { min, max } = (filterValue ?? {}) as { min?: number; max?: number };
  const n = Number(row.getValue(columnId));
  if (Number.isNaN(n)) return false;
  if (min !== undefined && n < min) return false;
  return !(max !== undefined && n > max);
};

const dateRangeFilterFn = (row: FilterRow, columnId: string, filterValue: unknown): boolean => {
  const { from, to } = (filterValue ?? {}) as { from?: string; to?: string };
  // ISO strings compare lexically in chronological order, so no Date parsing is needed — but only
  // once both sides are the same PRECISION. `<input type="date">` yields "2024-01-05" while a Date
  // cell serialises to "2024-01-05T00:00:00.000Z", and "2024-01-05T…" > "2024-01-05" lexically, so
  // the upper bound excluded the whole of its own end day: Jan 1-5 returned Jan 1-4. Comparing on
  // the date part alone makes `to` inclusive, which is what picking a day in a range means.
  // (`from` happened to work, which is exactly what made the asymmetry hard to see.)
  const day = asText(row.getValue(columnId)).slice(0, 10);
  if (!day) return false;
  if (from && day < from.slice(0, 10)) return false;
  return !(to && day > to.slice(0, 10));
};

/** The filter value each `kind` hands to its filter fn — the shape the fns above read. */
function filterPayload(value: FilterValue): unknown {
  switch (value.kind) {
    case "facet": {
      return value.values;
    }
    case "text": {
      return value.value;
    }
    case "number": {
      return { min: value.min, max: value.max };
    }
    case "dateRange": {
      return { from: value.from, to: value.to };
    }
  }
}

/** Whether a filter value actually narrows anything — an empty facet or blank text does not,
 *  so it must not light up the chip row or count as `isFiltered`. */
function isNarrowing(value: FilterValue): boolean {
  switch (value.kind) {
    case "facet": {
      return value.values.length > 0;
    }
    case "text": {
      return value.value.trim().length > 0;
    }
    case "number": {
      return value.min !== undefined || value.max !== undefined;
    }
    case "dateRange": {
      return Boolean(value.from || value.to);
    }
  }
}

function describeFilter(value: FilterValue): string {
  switch (value.kind) {
    case "facet": {
      return value.values.join(", ");
    }
    case "text": {
      return value.value;
    }
    case "number": {
      if (value.min !== undefined && value.max !== undefined) return `${value.min}–${value.max}`;
      if (value.min !== undefined) return `≥ ${value.min}`;
      return `≤ ${value.max}`;
    }
    case "dateRange": {
      if (value.from && value.to) return `${value.from} – ${value.to}`;
      return value.from ? `from ${value.from}` : `until ${value.to}`;
    }
  }
}

export function useTable<Row, K extends string = string>(options: UseTableOptions<Row, K>): UseTableResult<Row, K> {
  const {
    rows,
    columns,
    getRowId,
    manual = false,
    rowCount,
    paginate = true,
    expansion,
    onPageChange,
    onPageSizeChange,
    onSortChange,
    onQueryChange,
    onSelectionChange,
    onExpandedChange,
  } = options;

  const leafColumns = React.useMemo(() => flattenColumns(columns), [columns]);
  /** `key` → leaf column, so the global filter can resolve the ONE column it is asked about
   *  instead of re-sweeping all of them (see `globalFilterFn`). */
  const leafByKey = React.useMemo(
    // Keyed by plain `string`: TanStack hands the filter an untyped `columnId`, and every id we
    // register above IS one of these keys.
    () => new Map<string, (typeof leafColumns)[number]>(leafColumns.map((c) => [c.key, c])),
    [leafColumns]
  );

  /* ── controlled / uncontrolled state ─────────────────────────────────────── */

  const [sortState, setSortState] = React.useState<TableSort<K> | null>(options.defaultSort ?? null);
  const sort = options.sort !== undefined ? options.sort : sortState;

  const [queryState, setQueryState] = React.useState(options.defaultQuery ?? "");
  const query = options.query !== undefined ? options.query : queryState;

  const [pageState, setPageState] = React.useState(options.defaultPage ?? 1);
  const page = options.page !== undefined ? options.page : pageState;

  const [pageSizeState, setPageSizeState] = React.useState(options.defaultPageSize ?? 10);
  const pageSize = options.pageSize !== undefined ? options.pageSize : pageSizeState;

  const [selectionState, setSelectionState] = React.useState<ReadonlySet<string>>(() => toSet(options.defaultSelectedRows) ?? EMPTY_SET);
  const selection = toSet(options.selectedRows) ?? selectionState;

  const [expandedState, setExpandedState] = React.useState<ReadonlySet<string>>(() => toSet(options.defaultExpanded) ?? EMPTY_SET);
  const expanded = toSet(options.expanded) ?? expandedState;

  const [filters, setFilters] = React.useState<Partial<Record<K, FilterValue>>>({});
  const [columnVisibility, setColumnVisibilityState] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const c of leafColumns) if (c.defaultHidden) initial[c.key] = false;
    return initial;
  });

  React.useEffect(() => {
    if (options.pageSize !== undefined) warnPositiveInt("Table", "pageSize", options.pageSize);
    if (options.page !== undefined) warnPositiveInt("Table", "page", options.page);
    if (rowCount !== undefined) warnPositiveInt("Table", "rowCount", rowCount);
    // The uncontrolled seeds owe the same tripwire as their controlled twins: `defaultPageSize={0}`
    // slices [0,0), so a populated table renders the "Nothing here yet" empty state instead of rows.
    warnPositiveInt("Table", "defaultPageSize", options.defaultPageSize);
    warnPositiveInt("Table", "defaultPage", options.defaultPage);
    if (manual && rowCount === undefined && paginate) {
      devWarn("Table: `manual` pagination needs `rowCount` — without it the page count is unknowable and the footer will read `of 1`.");
    }
  }, [options.pageSize, options.page, options.defaultPageSize, options.defaultPage, rowCount, manual, paginate]);

  /* ── TanStack column defs (internal, never exposed) ───────────────────────── */

  const columnDefs = React.useMemo<ColumnDef<Row>[]>(
    () =>
      leafColumns.map((column) => {
        const filter = column.filter;
        // A facet's `getValue` exposes an array-valued cell's MEMBERS so faceting counts each one
        // instead of bucketing the stringified array. It used to do that by replacing `accessorFn`
        // — and `accessorFn` is the column's value for EVERYTHING: display, global filter, and
        // sorting. So a sortable facet column sorted by its tag arrays. Measured on three rows
        // labelled Zebra/Apple/Mango with tags [red,blue]/[green]/[blue], ascending returned
        // Mango, Apple, Zebra: ["blue"] < ["green"] < ["red","blue"].
        //
        // `getUniqueValues` is TanStack's actual channel for this (`getFacetedUniqueValues` reads it
        // per row, falling back to the accessor), so the facet feeds FACETING only and the accessor
        // goes back to being the column's one value.
        const facetAccessor = filter?.kind === "facet" ? filter.getValue : undefined;
        const accessorFn = (row: Row) => readValue(column, row);

        const filterFn =
          filter?.kind === "facet"
            ? // Per-column, because the facet values are no longer what `row.getValue` returns:
              // matching has to read the same members faceting counted, or a picked chip would
              // filter nothing.
              (row: { original: Row }, _columnId: string, filterValue: unknown) =>
                facetMatches(facetAccessor ? facetAccessor(row.original) : readValue(column, row.original), filterValue)
            : filter?.kind === "number"
              ? numberFilterFn
              : filter?.kind === "dateRange"
                ? dateRangeFilterFn
                : textFilterFn;

        return {
          id: column.key,
          accessorFn,
          // Always an array, per TanStack's contract for this option.
          ...(facetAccessor && {
            getUniqueValues: (row: Row) => {
              const v = facetAccessor(row);
              return Array.isArray(v) ? v : [v];
            },
          }),
          enableSorting: column.sortable ?? false,
          enableColumnFilter: Boolean(filter),
          enableHiding: column.hideable ?? true,
          filterFn: filterFn as unknown as FilterFn<Row>,
        } satisfies ColumnDef<Row>;
      }),
    [leafColumns]
  );

  const sorting = React.useMemo<SortingState>(() => (sort ? [{ id: sort.key, desc: sort.dir === "desc" }] : []), [sort]);

  const columnFilters = React.useMemo<ColumnFiltersState>(() => {
    const out: ColumnFiltersState = [];
    for (const [key, value] of Object.entries(filters) as [K, FilterValue][]) {
      if (value && isNarrowing(value)) out.push({ id: key, value: filterPayload(value) });
    }
    return out;
  }, [filters]);

  const tanstackExpanded = React.useMemo<ExpandedState>(() => {
    const out: Record<string, boolean> = {};
    for (const id of expanded) out[id] = true;
    return out;
  }, [expanded]);

  const getSubRows = React.useMemo(() => {
    if (!expansion) return;
    return (row: Row) => {
      const result = expansion(row);
      return result && "children" in result ? (result.children as Row[]) : undefined;
    };
  }, [expansion]);

  const table = useReactTable<Row>({
    data: rows as Row[],
    columns: columnDefs,
    getRowId: (row) => getRowId(row),
    getSubRows,
    state: {
      sorting,
      columnFilters,
      globalFilter: query,
      expanded: tanstackExpanded,
      columnVisibility,
      pagination: { pageIndex: Math.max(0, page - 1), pageSize },
    },
    manualSorting: manual,
    manualFiltering: manual,
    manualPagination: manual || !paginate,
    ...(manual && rowCount !== undefined && { rowCount }),
    // We own every reset (see the invariants at the top) — TanStack's automatic page reset would
    // fire on unrelated data identity changes and fight the clamp below.
    autoResetPageIndex: false,
    autoResetExpanded: false,
    // Reads ONLY the column it was handed. TanStack invokes the global filter once per
    // (row, globally-filterable column) and passes a row if any call returns true — so scanning
    // every column inside each call did the whole sweep once per column: N² text reads per
    // non-matching row. Measured at 100 rows × 10 columns with a query that matches nothing,
    // this went from 10,010 accessor calls to 1,010 — a flat 10×, and it grows with the column
    // count, undebounced, on every keystroke.
    //
    // The searched SET is unchanged: every leaf column gets an `accessorFn` above and none
    // disables global filtering, so TanStack calls this for each of them and the union is the
    // same set the old sweep walked. `readValue` (not the facet accessor) keeps the searched TEXT
    // identical too.
    globalFilterFn: (row, columnId, filterValue) => {
      const needle = String(filterValue ?? "").toLowerCase();
      if (!needle) return true;
      const column = leafByKey.get(columnId);
      return column ? asText(readValue(column, row.original)).toLowerCase().includes(needle) : false;
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getExpandedRowModel: getExpandedRowModel(),
    // `paginateExpandedRows: false` means expanded children ride with their parent instead of
    // consuming page slots — otherwise expanding a row reflows the page and can push its own
    // parent off it. It may ONLY be set alongside the pagination row model: with it on, the
    // EXPANDED model deliberately stops flattening (pagination re-expands after slicing), so
    // setting it without a pagination model silently hides every child row.
    ...(paginate && !manual && { getPaginationRowModel: getPaginationRowModel(), paginateExpandedRows: false }),
  });

  /* ── derived rows ─────────────────────────────────────────────────────────── */

  const filteredRows = React.useMemo(
    () => (manual ? rows : table.getFilteredRowModel().rows.map((r) => r.original)),
    // `table` is stable; the row model changes with the state above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [manual, rows, table, sorting, columnFilters, query]
  );

  const modelRows = manual ? null : table.getRowModel().rows;

  const visibleRows = React.useMemo(() => (modelRows ? modelRows.map((r) => r.original) : rows), [modelRows, rows]);

  const rowDepth = React.useMemo(() => {
    const map = new Map<string, number>();
    if (modelRows) for (const r of modelRows) map.set(r.id, r.depth);
    return map;
  }, [modelRows]);

  const totalRows = manual ? (rowCount ?? rows.length) : filteredRows.length;
  const pageCount = paginate ? Math.max(1, Math.ceil(totalRows / Math.max(1, pageSize))) : 1;

  /* ── setters — every invariant is enforced here, once ─────────────────────── */

  const commitPage = React.useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(1, next), pageCount);
      if (options.page === undefined) setPageState(clamped);
      onPageChange?.(clamped);
    },
    [onPageChange, options.page, pageCount]
  );

  /* ── invariant 3: clamp a page that has fallen out of range ───────────────── */
  // Runs as an effect rather than during render so the caller's `onPageChange` is notified too —
  // a controlled table must not be left holding a page its own data can no longer show. The floor
  // is 1, never 0: a filter that matches nothing shows an empty state on page 1, not a blank grid.
  React.useEffect(() => {
    if (!paginate) return;
    if (page > pageCount) commitPage(pageCount);
    else if (page < 1) commitPage(1);
  }, [page, pageCount, paginate, commitPage]);

  const commitSelection = React.useCallback(
    (next: ReadonlySet<string>) => {
      if (options.selectedRows === undefined) setSelectionState(next);
      onSelectionChange?.(next);
    },
    [onSelectionChange, options.selectedRows]
  );

  /** Invariant 4 — re-scoping the data invalidates a selection made against the old scope. */
  const resetSelection = React.useCallback(() => {
    if (selection.size > 0) commitSelection(EMPTY_SET);
  }, [commitSelection, selection]);

  /** Invariant 1 — narrowing the set means page 1; the old page number describes a set that no
   *  longer exists. Paired with `resetSelection` because both follow from the same cause. */
  const resetScope = React.useCallback(() => {
    if (options.page === undefined) setPageState(1);
    onPageChange?.(1);
    resetSelection();
  }, [onPageChange, options.page, resetSelection]);

  const setQuery = React.useCallback(
    (next: string) => {
      if (options.query === undefined) setQueryState(next);
      onQueryChange?.(next);
      resetScope();
    },
    [onQueryChange, options.query, resetScope]
  );

  const setFilter = React.useCallback(
    (key: K, value: FilterValue | null) => {
      setFilters((prev) => {
        const next = { ...prev };
        if (value === null) delete next[key];
        else next[key] = value;
        return next;
      });
      resetScope();
    },
    [resetScope]
  );

  const clearFilters = React.useCallback(() => {
    setFilters({});
    if (options.query === undefined) setQueryState("");
    onQueryChange?.("");
    resetScope();
  }, [onQueryChange, options.query, resetScope]);

  /** Invariant 2 — sorting RE-ORDERS the same set, so the page number still means something.
   *  Deliberately does not call `resetScope`. */
  const setSort = React.useCallback(
    (next: TableSort<K> | null) => {
      if (options.sort === undefined) setSortState(next);
      onSortChange?.(next);
    },
    [onSortChange, options.sort]
  );

  const toggleSort = React.useCallback(
    (key: K) => {
      if (!sort || sort.key !== key) setSort({ key, dir: "asc" });
      else if (sort.dir === "asc") setSort({ key, dir: "desc" });
      else setSort(null);
    },
    [setSort, sort]
  );

  const setPageSize = React.useCallback(
    (size: number) => {
      warnPositiveInt("Table", "pageSize", size);
      if (options.pageSize === undefined) setPageSizeState(size);
      onPageSizeChange?.(size);
      resetScope();
    },
    [onPageSizeChange, options.pageSize, resetScope]
  );

  const setPage = React.useCallback(
    (next: number) => {
      commitPage(next);
      resetSelection();
    },
    [commitPage, resetSelection]
  );

  /* ── selection ────────────────────────────────────────────────────────────── */

  /**
   * The two id sets selection reasons about — and they must describe the SAME population.
   *
   * `visibleRows` is TanStack's expanded model, so with a tree it is parents PLUS whatever children
   * happen to be open, while `filteredRows` is roots only. Comparing the two produced a selection
   * that disagreed with itself in both directions: the header checkbox added child ids (breaking
   * the guarantee table.md states verbatim — "selecting a parent does not select its children", the
   * line that stops "delete these 3" meaning 3 + 47 descendants), while "Select all N" added roots
   * only and left every expanded child unticked beneath a checked header.
   *
   * Restricting the page set to DEPTH-0 rows makes both operate on the same thing: a row you can
   * select is a row the filter returned. Expanding a branch changes what is on screen, never what
   * "all" means. `selectableRows` additionally drops rows the caller marked disabled — the per-row
   * checkbox already rendered them disabled, but select-all added their ids anyway and handed them
   * to `bulkActions[].onClick`, so a Delete could remove rows the UI showed as untouchable.
   */
  const isSelectable = React.useCallback(
    (row: Row) => (rowDepth.get(getRowId(row)) ?? 0) === 0 && !options.disabledRows?.(row),
    [rowDepth, getRowId, options.disabledRows]
  );

  const pageIds = React.useMemo(() => visibleRows.filter(isSelectable).map(getRowId), [visibleRows, isSelectable, getRowId]);
  const allIds = React.useMemo(() => filteredRows.filter((row) => !options.disabledRows?.(row)).map(getRowId), [filteredRows, getRowId, options.disabledRows]);

  const selState: SelectionState = React.useMemo(() => {
    if (selection.size === 0) return "none";
    if (allIds.length > 0 && selection.size >= allIds.length && allIds.every((id) => selection.has(id))) return "all";
    if (pageIds.length > 0 && pageIds.every((id) => selection.has(id))) return "page";
    return "some";
  }, [allIds, pageIds, selection]);

  const toggleRow = React.useCallback(
    (id: string) => {
      const next = new Set(selection);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      commitSelection(next);
    },
    [commitSelection, selection]
  );

  const selectOnly = React.useCallback((id: string) => commitSelection(new Set([id])), [commitSelection]);

  const togglePage = React.useCallback(() => {
    const everySelected = pageIds.length > 0 && pageIds.every((id) => selection.has(id));
    const next = new Set(selection);
    for (const id of pageIds) {
      if (everySelected) next.delete(id);
      else next.add(id);
    }
    commitSelection(next);
  }, [commitSelection, pageIds, selection]);

  const selectAll = React.useCallback(() => commitSelection(new Set(allIds)), [allIds, commitSelection]);
  const clearSelection = React.useCallback(() => commitSelection(EMPTY_SET), [commitSelection]);

  /* ── expansion ────────────────────────────────────────────────────────────── */

  const commitExpanded = React.useCallback(
    (next: ReadonlySet<string>) => {
      if (options.expanded === undefined) setExpandedState(next);
      onExpandedChange?.(next);
    },
    [onExpandedChange, options.expanded]
  );

  const toggleExpanded = React.useCallback(
    (id: string) => {
      const next = new Set(expanded);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      commitExpanded(next);
    },
    [commitExpanded, expanded]
  );

  const expandAll = React.useCallback(() => {
    if (!expansion) return;
    const ids = new Set<string>();
    const walk = (list: readonly Row[]) => {
      for (const row of list) {
        const result = expansion(row);
        if (!result) continue;
        ids.add(getRowId(row));
        if ("children" in result && result.children) walk(result.children);
      }
    };
    walk(rows);
    commitExpanded(ids);
  }, [commitExpanded, expansion, getRowId, rows]);

  const collapseAll = React.useCallback(() => commitExpanded(EMPTY_SET), [commitExpanded]);

  /* ── facets + chips ───────────────────────────────────────────────────────── */

  const facetCounts = React.useCallback(
    (key: K) => {
      const column = table.getColumn(key);
      const raw = column?.getFacetedUniqueValues() ?? new Map<unknown, number>();
      const out = new Map<string, number>();
      for (const [value, count] of raw) {
        if (Array.isArray(value)) {
          for (const member of value) out.set(asText(member), (out.get(asText(member)) ?? 0) + count);
        } else if (value !== null && value !== undefined) {
          out.set(asText(value), (out.get(asText(value)) ?? 0) + count);
        }
      }
      return out;
    },
    [table]
  );

  const activeFilters = React.useMemo<ActiveFilter<K>[]>(() => {
    const out: ActiveFilter<K>[] = [];
    for (const [key, value] of Object.entries(filters) as [K, FilterValue][]) {
      if (!value || !isNarrowing(value)) continue;
      const column = leafColumns.find((c) => c.key === key);
      const declared = column?.filter;
      const label = (declared && "label" in declared && declared.label) || (typeof column?.header === "string" ? column.header : key);
      out.push({ key, label, display: describeFilter(value), clear: () => setFilter(key, null) });
    }
    return out;
  }, [filters, leafColumns, setFilter]);

  const isFiltered = activeFilters.length > 0 || query.trim().length > 0;

  /* ── column visibility ────────────────────────────────────────────────────── */

  const setColumnVisible = React.useCallback((key: K, visible: boolean) => {
    setColumnVisibilityState((prev) => ({ ...prev, [key]: visible }));
  }, []);

  const toggleColumn = React.useCallback((key: K) => {
    setColumnVisibilityState((prev) => ({ ...prev, [key]: prev[key] === false }));
  }, []);

  /* ── tree geometry ────────────────────────────────────────────────────────── */

  const isTree = React.useMemo(() => (expansion ? rows.some((row) => expansionChildren(expansion(row)) !== null) : false), [expansion, rows]);

  return {
    rows: visibleRows,
    filteredRows,
    totalRows,
    query,
    setQuery,
    filters,
    setFilter,
    clearFilters,
    activeFilters,
    isFiltered,
    facetCounts,
    sort,
    setSort,
    toggleSort,
    page,
    pageCount,
    pageSize,
    setPage,
    setPageSize,
    selection,
    selectionState: selState,
    toggleRow,
    selectOnly,
    togglePage,
    selectAll,
    clearSelection,
    expanded,
    toggleExpanded,
    expandAll,
    collapseAll,
    columnVisibility,
    toggleColumn,
    setColumnVisible,
    columns,
    expansion,
    disabledRows: options.disabledRows,
    getRowId,
    isTree,
    rowDepth,
  };
}
