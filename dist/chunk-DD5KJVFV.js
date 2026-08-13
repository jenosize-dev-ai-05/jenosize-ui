import { Pagination } from './chunk-6MMBQVRO.js';
import { Callout } from './chunk-LQURV7HQ.js';
import { DropdownMenu } from './chunk-ZD3MOLIB.js';
import { Badge } from './chunk-54SIZR63.js';
import { Skeleton, skeletonWidth } from './chunk-LLPWQDF7.js';
import { AlertDialog } from './chunk-74AIU53R.js';
import { Select } from './chunk-D6XO4JVM.js';
import { Tag } from './chunk-LYXPJERB.js';
import { useDebounced } from './chunk-F6NLE6XJ.js';
import { ScrollView } from './chunk-SKJC2KYD.js';
import { Checkbox } from './chunk-5XPMY2LF.js';
import { SURFACE_BASE, surfaceBox, SURFACE_EDGE_OVERLAY } from './chunk-45Y2ZGNK.js';
import { ruleEdge } from './chunk-LCG34A5T.js';
import { useLinkResolver } from './chunk-5AZKP4KZ.js';
import { Button } from './chunk-OACWA4TC.js';
import { ButtonUtility } from './chunk-AZ7DKRBY.js';
import { overflowClasses } from './chunk-DWKILXHE.js';
import { Input } from './chunk-7GUPNTAH.js';
import { TooltipExport } from './chunk-KZP6B6B3.js';
import { ChevronRightIcon, ArrowDownIcon, ChevronsUpDownIcon, CircleAlertIcon, InboxIcon, EllipsisVerticalIcon, SearchIcon, Columns3Icon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-RJTVCA62.js';
import { warnPositiveInt, warnNonNegativeInt, devWarn } from './chunk-QDYE5LVT.js';
import { useReactTable, getPaginationRowModel, getExpandedRowModel, getFacetedUniqueValues, getFacetedRowModel, getFilteredRowModel, getSortedRowModel, getCoreRowModel } from '@tanstack/react-table';
import * as React from 'react';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';

// src/components/table/columns.ts
function isColumnGroup(entry) {
  return "columns" in entry && Array.isArray(entry.columns);
}
function flattenColumns(columns) {
  const out = [];
  for (const entry of columns) {
    if (isColumnGroup(entry)) out.push(...entry.columns);
    else out.push(entry);
  }
  return out;
}
function hasColumnGroups(columns) {
  return columns.some((entry) => isColumnGroup(entry));
}
function expansionChildren(result) {
  if (!result || !("children" in result)) return null;
  const children = result.children;
  return children && children.length > 0 ? children : null;
}
function expansionDetail(result) {
  if (!result || !("detail" in result)) return null;
  return result.detail ?? null;
}
var toSet = (v) => v === void 0 ? void 0 : v instanceof Set ? v : new Set(v);
var EMPTY_SET = /* @__PURE__ */ new Set();
var EMPTY_FILTERS = Object.freeze({});
var EMPTY_PAGINATE = Object.freeze({});
function readValue(column, row) {
  if (column.value) return column.value(row);
  return row[column.key];
}
function asText(value) {
  if (value === null || value === void 0) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}
var facetMatches = (raw, filterValue) => {
  const wanted = filterValue;
  if (!wanted || wanted.length === 0) return true;
  if (Array.isArray(raw)) return raw.some((v) => wanted.includes(asText(v)));
  return wanted.includes(asText(raw));
};
var textFilterFn = (row, columnId, filterValue) => {
  const needle = String(filterValue ?? "").toLowerCase();
  if (!needle) return true;
  return asText(row.getValue(columnId)).toLowerCase().includes(needle);
};
var numberFilterFn = (row, columnId, filterValue) => {
  const { min, max } = filterValue ?? {};
  const n = Number(row.getValue(columnId));
  if (Number.isNaN(n)) return false;
  if (min !== void 0 && n < min) return false;
  return !(max !== void 0 && n > max);
};
var dateRangeFilterFn = (row, columnId, filterValue) => {
  const { from, to } = filterValue ?? {};
  const day = asText(row.getValue(columnId)).slice(0, 10);
  if (!day) return false;
  if (from && day < from.slice(0, 10)) return false;
  return !(to && day > to.slice(0, 10));
};
function filterPayload(value) {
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
function isNarrowing(value) {
  switch (value.kind) {
    case "facet": {
      return value.values.length > 0;
    }
    case "text": {
      return value.value.trim().length > 0;
    }
    case "number": {
      return value.min !== void 0 || value.max !== void 0;
    }
    case "dateRange": {
      return Boolean(value.from || value.to);
    }
  }
}
function describeFilter(value) {
  switch (value.kind) {
    case "facet": {
      return value.values.join(", ");
    }
    case "text": {
      return value.value;
    }
    case "number": {
      if (value.min !== void 0 && value.max !== void 0) return `${value.min}\u2013${value.max}`;
      if (value.min !== void 0) return `\u2265 ${value.min}`;
      return `\u2264 ${value.max}`;
    }
    case "dateRange": {
      if (value.from && value.to) return `${value.from} \u2013 ${value.to}`;
      return value.from ? `from ${value.from}` : `until ${value.to}`;
    }
  }
}
function useTable(options) {
  const {
    rows,
    columns,
    getRowId,
    manual = false,
    paginate,
    selection: selectionMode = "none",
    expansion,
    onSortChange,
    onQueryChange,
    onFiltersChange,
    onSelectionChange,
    onExpandedChange
  } = options;
  const pg = paginate === false ? null : paginate ?? EMPTY_PAGINATE;
  const paginateOn = pg !== null;
  const { rowCount, onPageChange, onPageSizeChange } = pg ?? EMPTY_PAGINATE;
  const leafColumns = React.useMemo(() => flattenColumns(columns), [columns]);
  const leafByKey = React.useMemo(
    // Keyed by plain `string`: TanStack hands the filter an untyped `columnId`, and every id we
    // register above IS one of these keys.
    () => new Map(leafColumns.map((c) => [c.key, c])),
    [leafColumns]
  );
  const [sortState, setSortState] = React.useState(options.defaultSort ?? null);
  const sort = options.sort !== void 0 ? options.sort : sortState;
  const [queryState, setQueryState] = React.useState(options.defaultQuery ?? "");
  const query = options.query !== void 0 ? options.query : queryState;
  const searchDebounce = options.searchDebounce ?? 0;
  const debouncedQuery = useDebounced(query, searchDebounce);
  const appliedQuery = query === "" ? "" : debouncedQuery;
  const [pageState, setPageState] = React.useState(pg?.defaultPage ?? 1);
  const page = pg?.page !== void 0 ? pg.page : pageState;
  const [pageSizeState, setPageSizeState] = React.useState(pg?.defaultPageSize ?? 10);
  const pageSize = pg?.pageSize !== void 0 ? pg.pageSize : pageSizeState;
  const [selectionState, setSelectionState] = React.useState(() => toSet(options.defaultSelectedRows) ?? EMPTY_SET);
  const selection = toSet(options.selectedRows) ?? selectionState;
  const [expandedState, setExpandedState] = React.useState(() => toSet(options.defaultExpanded) ?? EMPTY_SET);
  const expanded = toSet(options.expanded) ?? expandedState;
  const [filtersState, setFiltersState] = React.useState(options.defaultFilters ?? EMPTY_FILTERS);
  const filters = options.filters !== void 0 ? options.filters : filtersState;
  const [columnVisibility, setColumnVisibilityState] = React.useState(() => {
    const initial = {};
    for (const c of leafColumns) if (c.defaultHidden) initial[c.key] = false;
    return initial;
  });
  React.useEffect(() => {
    if (pg?.pageSize !== void 0) warnPositiveInt("Table", "pageSize", pg.pageSize);
    if (pg?.page !== void 0) warnPositiveInt("Table", "page", pg.page);
    if (rowCount !== void 0) warnPositiveInt("Table", "rowCount", rowCount);
    warnPositiveInt("Table", "defaultPageSize", pg?.defaultPageSize);
    warnPositiveInt("Table", "defaultPage", pg?.defaultPage);
    warnNonNegativeInt("Table", "searchDebounce", options.searchDebounce);
    if (manual && paginateOn && rowCount === void 0) {
      devWarn("Table: `manual` pagination needs `rowCount` \u2014 without it the page count is unknowable and the footer will read `of 1`.");
    }
  }, [pg?.pageSize, pg?.page, pg?.defaultPageSize, pg?.defaultPage, rowCount, manual, paginateOn, options.searchDebounce]);
  const columnDefs = React.useMemo(
    () => leafColumns.map((column) => {
      const filter = column.filter;
      const facetAccessor = filter?.kind === "facet" ? filter.getValue : void 0;
      const accessorFn = (row) => readValue(column, row);
      const filterFn = filter?.kind === "facet" ? (
        // Per-column, because the facet values are no longer what `row.getValue` returns:
        // matching has to read the same members faceting counted, or a picked chip would
        // filter nothing.
        (row, _columnId, filterValue) => facetMatches(facetAccessor ? facetAccessor(row.original) : readValue(column, row.original), filterValue)
      ) : filter?.kind === "number" ? numberFilterFn : filter?.kind === "dateRange" ? dateRangeFilterFn : textFilterFn;
      return {
        id: column.key,
        accessorFn,
        // Always an array, per TanStack's contract for this option.
        ...facetAccessor && {
          getUniqueValues: (row) => {
            const v = facetAccessor(row);
            return Array.isArray(v) ? v : [v];
          }
        },
        enableSorting: column.sortable ?? false,
        enableColumnFilter: Boolean(filter),
        enableHiding: column.hideable ?? true,
        filterFn
      };
    }),
    [leafColumns]
  );
  const sorting = React.useMemo(() => sort ? [{ id: sort.key, desc: sort.dir === "desc" }] : [], [sort]);
  const columnFilters = React.useMemo(() => {
    const out = [];
    for (const [key, value] of Object.entries(filters)) {
      if (value && isNarrowing(value)) out.push({ id: key, value: filterPayload(value) });
    }
    return out;
  }, [filters]);
  const tanstackExpanded = React.useMemo(() => {
    const out = {};
    for (const id of expanded) out[id] = true;
    return out;
  }, [expanded]);
  const getSubRows = React.useMemo(() => {
    if (!expansion) return;
    return (row) => {
      const result = expansion(row);
      return result && "children" in result ? result.children : void 0;
    };
  }, [expansion]);
  const table = useReactTable({
    data: rows,
    columns: columnDefs,
    getRowId: (row) => getRowId(row),
    getSubRows,
    state: {
      sorting,
      columnFilters,
      globalFilter: appliedQuery,
      expanded: tanstackExpanded,
      columnVisibility,
      pagination: { pageIndex: Math.max(0, page - 1), pageSize }
    },
    manualSorting: manual,
    manualFiltering: manual,
    manualPagination: manual || !paginateOn,
    ...manual && rowCount !== void 0 && { rowCount },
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
    ...paginateOn && !manual && { getPaginationRowModel: getPaginationRowModel(), paginateExpandedRows: false }
  });
  const filteredRows = React.useMemo(
    () => manual ? rows : table.getFilteredRowModel().rows.map((r) => r.original),
    // `table` is stable; the row model changes with the state above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [manual, rows, table, sorting, columnFilters, appliedQuery]
  );
  const modelRows = manual ? null : table.getRowModel().rows;
  const visibleRows = React.useMemo(() => modelRows ? modelRows.map((r) => r.original) : rows, [modelRows, rows]);
  const rowDepth = React.useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    if (modelRows) for (const r of modelRows) map.set(r.id, r.depth);
    return map;
  }, [modelRows]);
  const totalRows = manual ? rowCount ?? rows.length : filteredRows.length;
  const pageCount = paginateOn ? Math.max(1, Math.ceil(totalRows / Math.max(1, pageSize))) : 1;
  const commitPage = React.useCallback(
    (next) => {
      const clamped = Math.min(Math.max(1, next), pageCount);
      if (pg?.page === void 0) setPageState(clamped);
      onPageChange?.(clamped);
    },
    [onPageChange, pg?.page, pageCount]
  );
  React.useEffect(() => {
    if (!paginateOn) return;
    if (page > pageCount) commitPage(pageCount);
    else if (page < 1) commitPage(1);
  }, [page, pageCount, paginateOn, commitPage]);
  const commitSelection = React.useCallback(
    (next) => {
      if (options.selectedRows === void 0) setSelectionState(next);
      onSelectionChange?.(next);
    },
    [onSelectionChange, options.selectedRows]
  );
  const resetSelection = React.useCallback(() => {
    if (selection.size > 0) commitSelection(EMPTY_SET);
  }, [commitSelection, selection]);
  const resetPage = React.useCallback(() => {
    if (page === 1) return;
    if (pg?.page === void 0) setPageState(1);
    onPageChange?.(1);
  }, [onPageChange, page, pg?.page]);
  const resetScope = React.useCallback(() => {
    resetPage();
    resetSelection();
  }, [resetPage, resetSelection]);
  const setQuery = React.useCallback(
    (next) => {
      if (options.query === void 0) setQueryState(next);
      onQueryChange?.(next);
      if (searchDebounce <= 0) resetScope();
    },
    [onQueryChange, options.query, resetScope, searchDebounce]
  );
  const appliedQueryRef = React.useRef(appliedQuery);
  React.useEffect(() => {
    if (appliedQueryRef.current === appliedQuery) return;
    appliedQueryRef.current = appliedQuery;
    if (searchDebounce > 0) resetScope();
  }, [appliedQuery, searchDebounce]);
  const commitFilters = React.useCallback(
    (next) => {
      if (options.filters === void 0) setFiltersState(next);
      onFiltersChange?.(next);
    },
    [onFiltersChange, options.filters]
  );
  const setFilter = React.useCallback(
    (key, value) => {
      const next = { ...filters };
      if (value === null) delete next[key];
      else next[key] = value;
      commitFilters(next);
      resetScope();
    },
    [commitFilters, filters, resetScope]
  );
  const clearFilters = React.useCallback(() => {
    if (Object.keys(filters).length > 0) commitFilters(EMPTY_FILTERS);
    if (options.query === void 0) setQueryState("");
    onQueryChange?.("");
    resetScope();
  }, [commitFilters, filters, onQueryChange, options.query, resetScope]);
  const setSort = React.useCallback(
    (next) => {
      if (options.sort === void 0) setSortState(next);
      onSortChange?.(next);
    },
    [onSortChange, options.sort]
  );
  const toggleSort = React.useCallback(
    (key) => {
      if (!sort || sort.key !== key) setSort({ key, dir: "asc" });
      else if (sort.dir === "asc") setSort({ key, dir: "desc" });
      else setSort(null);
    },
    [setSort, sort]
  );
  const setPageSize = React.useCallback(
    (size) => {
      warnPositiveInt("Table", "pageSize", size);
      if (pg?.pageSize === void 0) setPageSizeState(size);
      onPageSizeChange?.(size);
      resetPage();
    },
    [onPageSizeChange, pg?.pageSize, resetPage]
  );
  const setPage = commitPage;
  const isSelectable = React.useCallback(
    (row) => (rowDepth.get(getRowId(row)) ?? 0) === 0 && !options.disabledRows?.(row),
    [rowDepth, getRowId, options.disabledRows]
  );
  const pageIds = React.useMemo(() => visibleRows.filter(isSelectable).map(getRowId), [visibleRows, isSelectable, getRowId]);
  const allIds = React.useMemo(() => filteredRows.filter((row) => !options.disabledRows?.(row)).map(getRowId), [filteredRows, getRowId, options.disabledRows]);
  const selectionOnPage = React.useMemo(() => pageIds.filter((id) => selection.has(id)).length, [pageIds, selection]);
  const selState = React.useMemo(() => {
    if (selection.size === 0) return "none";
    if (allIds.length > 0 && selection.size >= totalRows && allIds.every((id) => selection.has(id))) return "all";
    if (pageIds.length > 0 && pageIds.every((id) => selection.has(id))) return "page";
    return "some";
  }, [allIds, pageIds, selection, totalRows]);
  const toggleRow = React.useCallback(
    (id) => {
      if (selectionMode === "none") return;
      if (selectionMode === "single") {
        commitSelection(selection.has(id) ? EMPTY_SET : /* @__PURE__ */ new Set([id]));
        return;
      }
      const next = new Set(selection);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      commitSelection(next);
    },
    [commitSelection, selection, selectionMode]
  );
  const selectOnly = React.useCallback(
    (id) => {
      if (selectionMode === "none") return;
      commitSelection(/* @__PURE__ */ new Set([id]));
    },
    [commitSelection, selectionMode]
  );
  const togglePage = React.useCallback(() => {
    if (selectionMode !== "multiple") return;
    const everySelected = pageIds.length > 0 && pageIds.every((id) => selection.has(id));
    const next = new Set(selection);
    for (const id of pageIds) {
      if (everySelected) next.delete(id);
      else next.add(id);
    }
    commitSelection(next);
  }, [commitSelection, pageIds, selection, selectionMode]);
  const selectAll = React.useCallback(() => {
    if (selectionMode !== "multiple") return;
    commitSelection(new Set(allIds));
  }, [allIds, commitSelection, selectionMode]);
  const clearSelection = React.useCallback(() => commitSelection(EMPTY_SET), [commitSelection]);
  const selectRange = React.useCallback(
    (fromId, toId) => {
      if (selectionMode !== "multiple") return;
      const from = pageIds.indexOf(fromId);
      const to = pageIds.indexOf(toId);
      if (from === -1 || to === -1) return;
      const next = new Set(selection);
      for (let i = Math.min(from, to); i <= Math.max(from, to); i += 1) next.add(pageIds[i]);
      commitSelection(next);
    },
    [commitSelection, pageIds, selection, selectionMode]
  );
  const commitExpanded = React.useCallback(
    (next) => {
      if (options.expanded === void 0) setExpandedState(next);
      onExpandedChange?.(next);
    },
    [onExpandedChange, options.expanded]
  );
  const toggleExpanded = React.useCallback(
    (id) => {
      const next = new Set(expanded);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      commitExpanded(next);
    },
    [commitExpanded, expanded]
  );
  const expandAll = React.useCallback(() => {
    if (!expansion) return;
    const ids = /* @__PURE__ */ new Set();
    const walk = (list) => {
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
  const facetCounts = React.useCallback(
    (key) => {
      const column = table.getColumn(key);
      const raw = column?.getFacetedUniqueValues() ?? /* @__PURE__ */ new Map();
      const out = /* @__PURE__ */ new Map();
      for (const [value, count] of raw) {
        if (Array.isArray(value)) {
          for (const member of value) out.set(asText(member), (out.get(asText(member)) ?? 0) + count);
        } else if (value !== null && value !== void 0) {
          out.set(asText(value), (out.get(asText(value)) ?? 0) + count);
        }
      }
      return out;
    },
    [table]
  );
  const activeFilters = React.useMemo(() => {
    const out = [];
    for (const [key, value] of Object.entries(filters)) {
      if (!value || !isNarrowing(value)) continue;
      const column = leafColumns.find((c) => c.key === key);
      const declared = column?.filter;
      const label2 = declared && "label" in declared && declared.label || (typeof column?.header === "string" ? column.header : key);
      out.push({ key, label: label2, display: describeFilter(value), clear: () => setFilter(key, null) });
    }
    return out;
  }, [filters, leafColumns, setFilter]);
  const isFiltered = activeFilters.length > 0 || appliedQuery.trim().length > 0;
  const setColumnVisible = React.useCallback((key, visible) => {
    setColumnVisibilityState((prev) => ({ ...prev, [key]: visible }));
  }, []);
  const toggleColumn = React.useCallback((key) => {
    setColumnVisibilityState((prev) => ({ ...prev, [key]: prev[key] === false }));
  }, []);
  const isTree = React.useMemo(() => expansion ? rows.some((row) => expansionChildren(expansion(row)) !== null) : false, [expansion, rows]);
  return {
    rows: visibleRows,
    filteredRows,
    totalRows,
    query,
    setQuery,
    appliedQuery,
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
    selectionMode,
    selection,
    selectionState: selState,
    selectionOnPage,
    toggleRow,
    selectRange,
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
    manual,
    columns,
    expansion,
    disabledRows: options.disabledRows,
    getRowId,
    isTree,
    rowDepth
  };
}
function cellContent(column, row) {
  if (column.cell) return column.cell(row);
  const raw = row[column.key];
  if (raw === null || raw === void 0) return null;
  if (raw instanceof Date) return raw.toISOString().slice(0, 10);
  if (React.isValidElement(raw)) return raw;
  return String(raw);
}
function toMenuItems(items, run) {
  return items.map((item) => {
    if ("separator" in item) return item;
    if ("type" in item) return item;
    if ("group" in item) return { group: item.group, items: toMenuItems(item.items, run) };
    if ("items" in item) {
      const { icon, items: children, ...rest } = item;
      return { ...rest, leading: icon, items: toMenuItems(children, run) };
    }
    const reason = item.disabled ? item.disabledReason : void 0;
    return {
      /* A disabled MENU row states its reason as supporting text rather than a tooltip. Two reasons,
         both structural: a popover anchored inside an open popover is its own problem, and a menu row
         already has a second line to give. It rides in the `label` node — `DropdownMenuActionItem`
         types `label` as a `ReactNode` — so it lands in the row's accessible NAME too, and is read
         out without anyone hovering. */
      /* The VISIBLE two lines are hidden from the name, and the name is spelled out once beside them.
         Name computation concatenates descendant text with no regard for the box model and trims each
         node, so the lines ran together as "DeleteNo permission to manage" — and neither a ", "
         separator node nor a NBSP survives the trim. Composing the string is the only spelling that
         says what a screen reader will actually read, instead of hoping the layout leaks a space. */
      label: reason ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("span", { "aria-hidden": "true", className: "flex flex-col items-start gap-0.5", children: [
          /* @__PURE__ */ jsx("span", { children: item.label }),
          /* @__PURE__ */ jsx("span", { className: "text-xs font-normal text-tertiary", children: reason })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "sr-only", children: `${item.label}, ${reason}` })
      ] }) : item.label,
      leading: item.icon,
      disabled: item.disabled,
      // The one lossy part of the map, and deliberately so: a menu row has `default | destructive`,
      // not the library's six-tone colour axis, because a menu is a stack of text rows and five
      // tints of text in one popup is noise. `error` is the one colour that MEANS something here.
      //
      // It was previously dropped entirely, so the same `color: "error"` Delete rendered red under
      // `icons`/`links` and plain under `menu` — the destructive action was the one action the
      // variants disagreed about.
      variant: item.color === "error" ? "destructive" : void 0,
      // A disabled action is never a link — `<a>` has no disabled state, and dropping the href is
      // what actually makes it inert (`DropdownMenu` still marks it `aria-disabled`).
      href: item.disabled ? void 0 : item.href,
      onClick: () => run(item)
    };
  });
}
function linkRender(action, resolveLink) {
  return action.disabled ? void 0 : resolveLink(action.href);
}
var LINK_SIZE = { sm: "sm", md: "md" };
function reasonOf(action) {
  return action.disabled ? action.disabledReason : void 0;
}
function reasonLabel(action) {
  const reason = reasonOf(action);
  return reason ? { "aria-label": `${action.label} \u2014 ${reason}` } : {};
}
function withReason(action, control, key) {
  const reason = reasonOf(action);
  if (!reason) return control;
  return /* @__PURE__ */ jsx(TooltipExport, { content: reason, children: /* @__PURE__ */ jsx("span", { tabIndex: 0, className: "inline-flex rounded-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2", children: control }) }, key);
}
function RowActionsCell({ row, actions, size, onConfirm, t }) {
  const run = (action) => {
    if (action.disabled) return;
    const fire = () => action.onClick?.();
    if (action.confirm) onConfirm({ label: action.label, color: action.color, confirm: action.confirm, run: fire });
    else fire();
  };
  const resolveLink = useLinkResolver();
  const slots = actions(row);
  if (slots.length === 0) return null;
  return /* @__PURE__ */ jsx("div", { className: "flex items-center gap-0.5", children: slots.map((slot, index) => {
    if (slot.display === "menu") {
      if (slot.items.length === 0) return null;
      const name = slot.label ?? t.rowActions;
      const menuReason = slot.disabled ? slot.disabledReason : void 0;
      if (menuReason) {
        return /* @__PURE__ */ jsx(TooltipExport, { content: menuReason, children: /* @__PURE__ */ jsx("span", { tabIndex: 0, className: "inline-flex rounded-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2", children: /* @__PURE__ */ jsx(ButtonUtility, { size: "sm", variant: "tertiary", icon: /* @__PURE__ */ jsx(EllipsisVerticalIcon, {}), "aria-label": `${name} \u2014 ${menuReason}`, disabled: true }) }) }, index);
      }
      return /* @__PURE__ */ jsx(
        DropdownMenu,
        {
          trigger: (
            // A bare `aria-label`, NOT `tooltip` — `ButtonUtility` wraps a tooltipped button in
            // `<Tooltip>`, and a wrapper between `Menu.Trigger` and the button ABSORBS the
            // `aria-haspopup`/`aria-expanded` the trigger needs to announce itself as a menu.
            // (SidebarNavigation hit the same edge and splits its trigger the same way.)
            /* @__PURE__ */ jsx(ButtonUtility, { size: "sm", variant: "tertiary", icon: /* @__PURE__ */ jsx(EllipsisVerticalIcon, {}), "aria-label": name, disabled: slot.disabled })
          ),
          items: toMenuItems(slot.items, run),
          align: "end"
        },
        index
      );
    }
    if (slot.display === "link") {
      return withReason(
        slot,
        /* @__PURE__ */ jsx(
          Button,
          {
            ...reasonLabel(slot),
            render: linkRender(slot, resolveLink),
            variant: "link",
            color: slot.color ?? "neutral",
            size: LINK_SIZE[size],
            leading: slot.icon,
            disabled: slot.disabled,
            className: "px-1.5",
            onClick: () => run(slot),
            children: slot.label
          },
          index
        ),
        index
      );
    }
    return withReason(
      slot,
      /* @__PURE__ */ jsx(
        ButtonUtility,
        {
          render: linkRender(slot, resolveLink),
          size: "sm",
          variant: "tertiary",
          icon: slot.icon,
          color: slot.color,
          ...reasonLabel(slot),
          tooltip: slot.label,
          disabled: slot.disabled,
          onClick: () => run(slot)
        },
        index
      ),
      index
    );
  }) });
}
function ConfirmAction({ action, onClose, t }) {
  return /* @__PURE__ */ jsx(
    AlertDialog,
    {
      open: true,
      onOpenChange: (next) => {
        if (!next) onClose();
      },
      title: action.confirm?.title ?? action.label,
      description: action.confirm?.description,
      footer: (close) => /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Button, { variant: "secondary", onClick: close, children: action.confirm?.cancelLabel ?? t.cancel }),
        /* @__PURE__ */ jsx(
          Button,
          {
            variant: "primary",
            color: action.color ?? "brand",
            onClick: () => {
              action.run();
              close();
            },
            children: action.confirm?.confirmLabel ?? action.label
          }
        )
      ] })
    }
  );
}
function TableErrorState({ error, onRetry, t }) {
  if (typeof error !== "string") return /* @__PURE__ */ jsx(Fragment, { children: error });
  return /* @__PURE__ */ jsx(
    Callout,
    {
      color: "error",
      icon: /* @__PURE__ */ jsx(CircleAlertIcon, {}),
      title: error,
      description: t.errorDescription,
      actions: onRetry ? [{ label: t.errorRetry, onClick: onRetry, variant: "primary" }] : void 0
    }
  );
}
function TableEmptyState({
  isFiltered,
  query,
  onClearFilters,
  t
}) {
  const typed = query.trim();
  return /* @__PURE__ */ jsx(
    Callout,
    {
      icon: /* @__PURE__ */ jsx(InboxIcon, {}),
      title: isFiltered ? t.emptyFilteredTitle : t.emptyTitle,
      description: !isFiltered ? t.emptyDescription : typed ? t.emptySearch({ query: typed }) : t.emptyFilteredDescription,
      actions: isFiltered ? [{ label: t.clearFilters, onClick: onClearFilters }] : void 0
    }
  );
}
function label(column) {
  return column.header ?? column.key;
}
function TableCardStack(props) {
  const {
    table,
    columns,
    dividers = "line",
    getRowId,
    size,
    selection,
    rowActions,
    expansion,
    rowClick,
    disabledRows,
    loading,
    loadingRows = 5,
    error,
    onRetry,
    empty,
    onConfirm,
    t
  } = props;
  const primary = columns.find((column) => column.cardPriority === "primary") ?? columns[0];
  const body = columns.filter((column) => column !== primary && column.cardPriority !== "hidden");
  const sortable = columns.filter((column) => column.sortable);
  const pad = size === "sm" ? "p-4" : "p-5";
  if (!loading && error != null) {
    return /* @__PURE__ */ jsx("div", { className: pad, children: /* @__PURE__ */ jsx(TableErrorState, { error, onRetry, t }) });
  }
  if (!loading && table.rows.length === 0) {
    return /* @__PURE__ */ jsx("div", { className: pad, children: empty ?? /* @__PURE__ */ jsx(TableEmptyState, { isFiltered: table.isFiltered, query: table.query, onClearFilters: table.clearFilters, t }) });
  }
  if (loading) {
    return /* @__PURE__ */ jsx("ul", { "aria-busy": "true", className: "divide-y divide-border-secondary", children: Array.from({ length: loadingRows }, (_, index) => /* @__PURE__ */ jsxs("li", { className: cn("flex flex-col gap-3", pad), children: [
      /* @__PURE__ */ jsx(Skeleton, { className: "h-5 w-1/2" }),
      /* @__PURE__ */ jsx(Skeleton, { className: cn("h-4", skeletonWidth(index)) }),
      /* @__PURE__ */ jsx(Skeleton, { className: cn("h-4", skeletonWidth(index + 2)) })
    ] }, index)) });
  }
  const rowClickSelects = rowClick === "select";
  const rowClickExpands = rowClick === "expand";
  const onRowClick = typeof rowClick === "function" ? rowClick : null;
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    sortable.length > 0 ? /* @__PURE__ */ jsxs("div", { className: cn("flex items-center gap-2 px-4 py-3", ruleEdge(dividers, "bottom")), children: [
      /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-sm text-tertiary", children: [
        /* @__PURE__ */ jsx("span", { className: "whitespace-nowrap", children: t.sortBy }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: table.sort?.key ?? "",
            onChange: (event) => table.setSort(event.target.value ? { key: event.target.value, dir: table.sort?.dir ?? "asc" } : null),
            className: "h-9 rounded-lg bg-primary px-3 text-sm text-primary ring-1 ring-secondary outline-focus-ring ring-inset focus-visible:outline-2",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: t.sortNone }),
              sortable.map((column) => /* @__PURE__ */ jsx("option", { value: column.key, children: typeof column.header === "string" ? column.header : column.key }, column.key))
            ]
          }
        )
      ] }),
      table.sort ? /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => table.setSort({ key: table.sort.key, dir: table.sort.dir === "asc" ? "desc" : "asc" }),
          className: "rounded-lg px-2 py-1 text-sm text-tertiary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2",
          children: table.sort.dir === "asc" ? "Ascending" : "Descending"
        }
      ) : null
    ] }) : null,
    /* @__PURE__ */ jsx("ul", { className: "divide-y divide-border-secondary", children: table.rows.map((row) => {
      const id = getRowId(row);
      const depth = table.rowDepth.get(id) ?? 0;
      const selected = table.selection.has(id);
      const disabled = disabledRows?.(row) ?? false;
      const resolved = expansion?.(row);
      const isBranch = expansionChildren(resolved) !== null;
      const detail = expansionDetail(resolved);
      const isOpen = table.expanded.has(id);
      const rowExpandable = Boolean(isBranch || detail);
      const clickable = !disabled && (onRowClick !== null || rowClickSelects && selection !== "none" || rowClickExpands && rowExpandable);
      const activateRow = () => {
        if (onRowClick) onRowClick(row);
        else if (rowClickSelects) (selection === "single" ? table.selectOnly : table.toggleRow)(id);
        else if (rowClickExpands) table.toggleExpanded(id);
      };
      return /* @__PURE__ */ jsxs(
        "li",
        {
          style: depth > 0 ? { paddingLeft: `calc(1rem + ${depth * 16}px)` } : void 0,
          className: cn("flex flex-col gap-3", pad, selected && "bg-brand-primary", disabled && "opacity-50"),
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
              selection !== "none" ? selection === "multiple" ? /* @__PURE__ */ jsx(Checkbox, { "aria-label": t.selectRow, checked: selected, disabled, onCheckedChange: () => table.toggleRow(id) }) : /* @__PURE__ */ jsx(
                "input",
                {
                  type: "radio",
                  "aria-label": t.selectRow,
                  checked: selected,
                  disabled,
                  onChange: () => table.selectOnly(id),
                  className: "mt-0.5 size-4 cursor-pointer accent-bg-brand-solid"
                }
              ) : null,
              /* @__PURE__ */ jsx(
                "div",
                {
                  className: cn(
                    "min-w-0 flex-1 text-sm font-medium text-primary",
                    clickable && "cursor-pointer rounded-sm outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
                  ),
                  onClick: clickable ? activateRow : void 0,
                  role: clickable && onRowClick ? "button" : void 0,
                  tabIndex: clickable && onRowClick ? 0 : void 0,
                  onKeyDown: clickable && onRowClick ? (event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    activateRow();
                  } : void 0,
                  children: primary ? cellContent(primary, row) : null
                }
              ),
              rowExpandable ? /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  "aria-label": isOpen ? t.collapseRow : t.expandRow,
                  "aria-expanded": isOpen,
                  onClick: () => table.toggleExpanded(id),
                  className: "flex size-6 shrink-0 items-center justify-center rounded-sm text-fg-quaternary outline-focus-ring hover:text-primary focus-visible:outline-2",
                  children: /* @__PURE__ */ jsx(ChevronRightIcon, { className: cn("size-4 transition-transform", isOpen && "rotate-90") })
                }
              ) : null
            ] }),
            /* @__PURE__ */ jsx("dl", { className: "flex flex-col gap-1.5", children: body.map((column) => /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-4 text-sm", children: [
              /* @__PURE__ */ jsx("dt", { className: "shrink-0 text-fg-quaternary", children: label(column) }),
              /* @__PURE__ */ jsx("dd", { className: cn("min-w-0 text-right text-tertiary", column.align === "end" && "tabular-nums"), children: cellContent(column, row) })
            ] }, column.key)) }),
            detail && isOpen ? /* @__PURE__ */ jsx("div", { className: "rounded-lg bg-secondary p-3", children: detail }) : null,
            rowActions ? /* @__PURE__ */ jsx("div", { className: cn("flex justify-end pt-3", ruleEdge(dividers, "top")), children: /* @__PURE__ */ jsx(RowActionsCell, { row, actions: rowActions, size, onConfirm, t }) }) : null
          ]
        },
        id
      );
    }) })
  ] });
}

// src/components/table/labels.ts
var TABLE_LABELS = {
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
  columnInfo: (ctx) => `About ${ctx.header}`,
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
  emptySearch: (ctx) => `Your search \u201C${ctx.query}\u201D did not match any rows. Try a different search, or clear the filters.`,
  clearFilters: "Clear filters",
  errorDescription: "The data could not be loaded.",
  errorRetry: "Try again",
  /* ── toolbar ───────────────────────────────────────────────────────── */
  /** Default behind `search.placeholder` / `search.label`. */
  search: "Search",
  /** LIVE REGION. The English default owns its own plural branch — a language with three forms
   *  owns the whole function, and `Intl.PluralRules` belongs to the app. */
  selectionCount: (ctx) => `${ctx.count} ${ctx.count === 1 ? "row" : "rows"} selected`,
  /** LIVE REGION, announced only after a selection has been made and then cleared. */
  selectionCleared: "No rows selected",
  removeFilter: (ctx) => `Remove ${ctx.label} filter`,
  filterMin: (ctx) => `${ctx.label} minimum`,
  filterMax: (ctx) => `${ctx.label} maximum`,
  /**
   * The SIGHTED half of those same two inputs. They were the tell that the gate had no
   * `placeholder` rule: both `aria-label`s above went through this table while the placeholder a
   * sighted user actually reads sat beside them as a literal.
   */
  filterMinPlaceholder: "Min",
  filterMaxPlaceholder: "Max",
  filterFrom: (ctx) => `${ctx.label} from`,
  filterTo: (ctx) => `${ctx.label} to`,
  /* ── responsive card mode ──────────────────────────────────────────── */
  sortBy: "Sort by",
  /** The "no sort" option in the card-mode sort select. */
  sortNone: "None"
};
var NAV_KEYS = /* @__PURE__ */ new Set(["ArrowDown", "ArrowUp", "Home", "End", " "]);
function useRowKeyboard({ rowIds, isDisabled, onToggle, onExtend, enabled }) {
  const [activeId, setActiveId] = React.useState(null);
  const anchorRef = React.useRef(null);
  const roving = activeId && rowIds.includes(activeId) ? activeId : rowIds[0] ?? null;
  const focusRow = React.useCallback((id, container) => {
    setActiveId(id);
    anchorRef.current ??= id;
    const next = container?.querySelector(`[data-row-id="${CSS.escape(id)}"]`);
    next?.focus();
  }, []);
  const handleKeyDown = React.useCallback(
    (id, event) => {
      if (event.target !== event.currentTarget) return;
      if (!NAV_KEYS.has(event.key)) return;
      const index = rowIds.indexOf(id);
      if (index === -1) return;
      if (event.key === " ") {
        if (!onToggle) return;
        event.preventDefault();
        if (!isDisabled(id)) onToggle(id);
        return;
      }
      event.preventDefault();
      const last = rowIds.length - 1;
      const targetIndex = event.key === "Home" ? 0 : event.key === "End" ? last : (
        /* Clamped, NOT wrapped. A wrap on a 200-row queue silently teleports you to the other
         * end of the list, and the two rows that stop are exactly the two where a user is
         * checking whether they have reached the end. */
        Math.min(last, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)))
      );
      const target = rowIds[targetIndex];
      if (!target || target === id) return;
      if (event.shiftKey && onExtend) onExtend(anchorRef.current ?? id, target);
      else anchorRef.current = target;
      focusRow(target, event.currentTarget.parentElement);
    },
    [focusRow, isDisabled, onExtend, onToggle, rowIds]
  );
  return {
    tabIndexFor: (id) => enabled ? id === roving ? 0 : -1 : void 0,
    handlerFor: (id) => enabled ? (event) => handleKeyDown(id, event) : void 0,
    /**
     * Shift+click, the pointer half of the same gesture — and the reason this returns a boolean: the
     * caller must NOT also run its own row-click action, or a shift-click would extend the selection
     * and open a record at the same time.
     */
    onRowPointerDown: (id, shiftKey) => {
      if (!enabled) return false;
      if (shiftKey && onExtend && anchorRef.current) {
        onExtend(anchorRef.current, id);
        return true;
      }
      anchorRef.current = id;
      return false;
    },
    onRowFocus: (id) => {
      if (!enabled) return;
      setActiveId(id);
      anchorRef.current ??= id;
    }
  };
}

// src/components/table/shared.ts
var SIZE = {
  sm: {
    head: "h-9",
    row: "min-h-14",
    px: "px-5",
    pxValue: "1.25rem",
    cellPy: "py-3",
    headPy: "py-2",
    selectionWidth: "w-9",
    gutterPx: "pl-5 pr-0",
    actionsPx: "px-3",
    cardPy: "py-4"
  },
  md: {
    head: "h-11",
    row: "min-h-18",
    px: "px-6",
    pxValue: "1.5rem",
    cellPy: "py-4",
    headPy: "py-2",
    selectionWidth: "w-11",
    gutterPx: "pl-6 pr-0",
    actionsPx: "px-4",
    cardPy: "py-5"
  }
};
var SHELL = cn(SURFACE_BASE, surfaceBox("outlined", "none"), SURFACE_EDGE_OVERLAY, "overflow-hidden");
var HEAD_LABEL = "text-xs font-semibold whitespace-nowrap text-fg-quaternary";
var CELL_TEXT = "text-sm text-tertiary";
var ROW_DIVIDER = "[&>td]:after:pointer-events-none [&>td]:after:absolute [&>td]:after:inset-x-0 [&>td]:after:bottom-0 [&>td]:after:h-px [&>td]:after:bg-border-secondary last:[&>td]:after:hidden [&:has(+tr:focus-visible)>td]:after:hidden focus-visible:[&>td]:after:hidden";
var HEAD_DIVIDER = "[&>th]:after:pointer-events-none [&>th]:after:absolute [&>th]:after:inset-x-0 [&>th]:after:bottom-0 [&>th]:after:h-px [&>th]:after:bg-border-secondary";
var HEAD_DIVIDER_CELL = "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border-secondary";
var ROW_BASE = "relative bg-primary transition-colors duration-100 ease-linear";
var ROW_HOVER = "hover:bg-secondary";
var ROW_SELECTED = "bg-brand-primary hover:bg-brand-primary";
var ROW_STRIPE = "bg-secondary";
var ROW_HOVER_STRIPED = "hover:bg-tertiary";
var ROW_CLICKABLE = (
  // `cursor-pointer` advertises the row to mouse users; the focus ring is what makes the same
  // affordance visible to a keyboard user, who can now actually reach it (WCAG 2.1.1 — see the
  // `tabIndex`/`onKeyDown` pair in `Table.tsx`). Inset, because a `<tr>` cannot be outlined
  // outside the table box without being clipped by the scroll container.
  //
  // Offset **-3**, not -2, so the ring clears the shell's 1px edge overlay. A row is flush with the
  // shell's inner edge, and `SURFACE_EDGE_OVERLAY` paints that hairline at `z-4` — above the row —
  // so at -2 the ring occupied px 0–2 from the row's edge and the overlay covered px 0–1: the LEFT
  // and RIGHT sides measured 1px against 2px top and bottom. At -3 the ring occupies px 1–3, clear
  // of the overlay, and all four sides render the full 2px.
  //
  // Raising the row up the ladder instead (`focus-visible:z-5`) does not work: the ring has to be
  // above the edge overlay, the overlay has to be above the sticky header's fill (that is what it
  // is FOR — the fill was erasing the card's hairline), and the header has to be above the row. The
  // three constraints are cyclic, and a row at `z-5` was measured painting straight over a
  // `stickyHeader`, hiding it. Insetting one more pixel sidesteps the ladder entirely.
  "cursor-pointer outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-3"
);
var ROW_DISABLED = "[&>td]:opacity-50 [&>td]:pointer-events-none";
var CELL_FOCUS = "outline-focus-ring focus-visible:z-1 focus-visible:outline-2 focus-visible:-outline-offset-2";
var SORT_ICON = "size-3 shrink-0 text-fg-quaternary";
var SCROLLER_VIEWPORT = "group/scroller relative";
var PIN_BASE = "sticky z-2";
var PIN_SHADOW_START = "before:pointer-events-none before:absolute before:inset-y-0 before:-right-2 before:w-2 before:opacity-0 before:transition-opacity before:shadow-[inset_8px_0_8px_-8px_rgb(0_0_0/0.15)] group-data-[overflowing]/scroller:before:opacity-100";
var PIN_SHADOW_END = "before:pointer-events-none before:absolute before:inset-y-0 before:-left-2 before:w-2 before:opacity-0 before:transition-opacity before:shadow-[inset_-8px_0_8px_-8px_rgb(0_0_0/0.15)] group-data-[overflowing]/scroller:before:opacity-100";
var ALIGN = {
  start: "text-left",
  end: "text-right tabular-nums"
};
var ALIGN_FLEX = {
  start: "justify-start",
  end: "justify-end"
};
var BAND = "flex flex-wrap items-center gap-3 px-4 py-3 md:px-6";
function SelectionAnnouncer({ count, t }) {
  const previouslyHad = React.useRef(false);
  if (count > 0) previouslyHad.current = true;
  const message = count > 0 ? t.selectionCount({ count }) : previouslyHad.current ? t.selectionCleared : "";
  return /* @__PURE__ */ jsx("div", { "aria-live": "polite", role: "status", className: "sr-only", children: message });
}
function TableToolbarBar({
  table,
  columns,
  toolbar,
  bulkActions,
  size,
  dividers = "line",
  disabled,
  onConfirm,
  rootRef,
  t
}) {
  const selectedCount = table.selection.size;
  const showBulk = selectedCount > 0 && bulkActions && bulkActions.length > 0;
  const announcer = /* @__PURE__ */ jsx(SelectionAnnouncer, { count: selectedCount, t });
  if (showBulk) {
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      announcer,
      /* @__PURE__ */ jsx(BulkBar, { table, actions: bulkActions, size, disabled, onConfirm, rootRef })
    ] });
  }
  if (!toolbar) return announcer;
  const search = toolbar.search;
  const filterable = columns.filter((column) => column.filter);
  const hideable = columns.filter((column) => (column.hideable ?? true) && column.header);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    announcer,
    /* @__PURE__ */ jsxs("div", { className: cn(BAND, ruleEdge(dividers, "bottom")), children: [
      search ? /* @__PURE__ */ jsx(
        Input,
        {
          size: size === "sm" ? "sm" : "md",
          type: "text",
          leading: /* @__PURE__ */ jsx(SearchIcon, {}),
          placeholder: typeof search === "object" && search.placeholder || t.search,
          "aria-label": typeof search === "object" && search.label || t.search,
          value: table.query,
          disabled,
          onChange: (event) => table.setQuery(event.target.value),
          className: "w-full sm:w-64"
        }
      ) : null,
      filterable.map((column) => /* @__PURE__ */ jsx(ColumnFilterControl, { column, table, size, disabled, t }, column.key)),
      /* @__PURE__ */ jsxs("div", { className: "ml-auto flex items-center gap-2", children: [
        toolbar.columnVisibility && hideable.length > 0 ? /* @__PURE__ */ jsx(
          DropdownMenu,
          {
            trigger: /* @__PURE__ */ jsx(Button, { variant: "secondary", size: size === "sm" ? "sm" : "md", leading: /* @__PURE__ */ jsx(Columns3Icon, {}), disabled, children: t.columns }),
            items: hideable.map((column) => ({
              type: "checkbox",
              label: typeof column.header === "string" ? column.header : column.key,
              checked: table.columnVisibility[column.key] !== false,
              onCheckedChange: () => table.toggleColumn(column.key)
            })),
            align: "end"
          }
        ) : null,
        toolbar.actions
      ] })
    ] }),
    table.activeFilters.length > 0 ? /* @__PURE__ */ jsxs("div", { className: cn(BAND, "gap-2 py-2", ruleEdge(dividers, "bottom")), children: [
      table.activeFilters.map((filter) => /* @__PURE__ */ jsxs(Tag, { size: "sm", onRemove: filter.clear, removeLabel: t.removeFilter({ label: filter.label }), children: [
        filter.label,
        ": ",
        filter.display
      ] }, filter.key)),
      /* @__PURE__ */ jsx(Button, { variant: "link", size: "sm", onClick: table.clearFilters, children: "Clear all" })
    ] }) : null
  ] });
}
function ColumnFilterControl({
  column,
  table,
  size,
  disabled,
  t
}) {
  const filter = column.filter;
  const label2 = "label" in filter && filter.label || (typeof column.header === "string" ? column.header : column.key);
  const current = table.filters[column.key];
  const controlSize = size === "sm" ? "sm" : "md";
  if (filter.kind === "facet") {
    const counts = table.facetCounts(column.key);
    const options = filter.options ?? // Sorted so the list is scannable. `toSorted` would be tidier but needs ES2023 and this
    // project targets ES2021 (tsconfig) — the spread already copies, so `sort` mutates nothing.
    // eslint-disable-next-line unicorn/no-array-sort, unicorn/prefer-iterator-to-array
    [...counts.keys()].sort((a, b) => a.localeCompare(b)).map((value) => ({ value, label: value }));
    const selected = current?.kind === "facet" ? current.values : [];
    return /* @__PURE__ */ jsx(
      Select,
      {
        multiple: true,
        size: controlSize,
        disabled,
        "aria-label": label2,
        placeholder: label2,
        maxRows: 1,
        value: selected,
        onValueChange: (values) => table.setFilter(column.key, { kind: "facet", values }),
        options: options.map((option) => ({
          value: option.value,
          label: option.label ?? option.value,
          trailing: counts.has(option.value) ? /* @__PURE__ */ jsx("span", { className: "text-xs text-fg-quaternary tabular-nums", children: counts.get(option.value) }) : void 0
        })),
        className: "w-40"
      }
    );
  }
  if (filter.kind === "text") {
    return /* @__PURE__ */ jsx(
      Input,
      {
        size: controlSize,
        type: "text",
        "aria-label": label2,
        placeholder: label2,
        disabled,
        value: current?.kind === "text" ? current.value : "",
        onChange: (event) => table.setFilter(column.key, { kind: "text", value: event.target.value }),
        className: "w-40"
      }
    );
  }
  if (filter.kind === "number") {
    const value = current && current.kind === "number" ? current : void 0;
    const min = value?.min;
    const max = value?.max;
    return /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsx(
        Input,
        {
          size: controlSize,
          type: "text",
          inputMode: "numeric",
          "aria-label": t.filterMin({ label: label2 }),
          placeholder: t.filterMinPlaceholder,
          disabled,
          value: min ?? "",
          onChange: (event) => table.setFilter(column.key, { kind: "number", min: event.target.value === "" ? void 0 : Number(event.target.value), max }),
          className: "w-20"
        }
      ),
      /* @__PURE__ */ jsx("span", { className: "text-sm text-fg-quaternary", children: "\u2013" }),
      /* @__PURE__ */ jsx(
        Input,
        {
          size: controlSize,
          type: "text",
          inputMode: "numeric",
          "aria-label": t.filterMax({ label: label2 }),
          placeholder: t.filterMaxPlaceholder,
          disabled,
          value: max ?? "",
          onChange: (event) => table.setFilter(column.key, { kind: "number", min, max: event.target.value === "" ? void 0 : Number(event.target.value) }),
          className: "w-20"
        }
      )
    ] });
  }
  const range = current && current.kind === "dateRange" ? current : void 0;
  const from = range?.from;
  const to = range?.to;
  return /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1.5", children: [
    /* @__PURE__ */ jsx(
      "input",
      {
        type: "date",
        "aria-label": t.filterFrom({ label: label2 }),
        disabled,
        value: from ?? "",
        onChange: (event) => table.setFilter(column.key, { kind: "dateRange", from: event.target.value || void 0, to }),
        className: "h-10 rounded-lg bg-primary px-3 text-sm text-primary ring-1 ring-secondary outline-focus-ring ring-inset focus-visible:outline-2"
      }
    ),
    /* @__PURE__ */ jsx("span", { className: "text-sm text-fg-quaternary", children: "\u2013" }),
    /* @__PURE__ */ jsx(
      "input",
      {
        type: "date",
        "aria-label": t.filterTo({ label: label2 }),
        disabled,
        value: to ?? "",
        onChange: (event) => table.setFilter(column.key, { kind: "dateRange", from, to: event.target.value || void 0 }),
        className: "h-10 rounded-lg bg-primary px-3 text-sm text-primary ring-1 ring-secondary outline-focus-ring ring-inset focus-visible:outline-2"
      }
    )
  ] });
}
function BulkBar({
  table,
  actions,
  size,
  disabled,
  onConfirm,
  rootRef
}) {
  const count = table.selection.size;
  const onPage = table.selectionOnPage;
  React.useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      const root = rootRef?.current;
      const active = root?.ownerDocument.activeElement ?? null;
      const focusIsIdle = active === null || active === root?.ownerDocument.body;
      if (root && !focusIsIdle && !root.contains(active)) return;
      table.clearSelection();
    };
    globalThis.addEventListener("keydown", onKeyDown);
    return () => globalThis.removeEventListener("keydown", onKeyDown);
  }, [table, rootRef]);
  return /* @__PURE__ */ jsxs("div", { className: cn(BAND, "bg-brand-primary"), children: [
    /* @__PURE__ */ jsxs("span", { className: "text-sm font-medium text-primary", children: [
      count,
      " selected",
      onPage < count ? /* @__PURE__ */ jsxs("span", { className: "font-normal text-tertiary", children: [
        " \xB7 ",
        onPage,
        " on this page"
      ] }) : null
    ] }),
    !table.manual && table.selectionState === "page" && table.totalRows > count ? /* @__PURE__ */ jsxs(Button, { variant: "link", size: "sm", onClick: table.selectAll, children: [
      "Select all ",
      table.totalRows
    ] }) : null,
    /* @__PURE__ */ jsxs("div", { className: "ml-auto flex items-center gap-2", children: [
      actions.map((action, index) => (
        // Index-keyed: `label` is caller-supplied free text, so two actions sharing one label
        // collided and React reused the wrong button's state.
        /* @__PURE__ */ jsx(
          Button,
          {
            variant: "secondary",
            color: action.color ?? "neutral",
            size: size === "sm" ? "sm" : "md",
            leading: action.icon,
            disabled,
            onClick: () => {
              const ids = table.selection;
              const fire = () => action.onClick(ids);
              if (action.confirm) onConfirm({ label: action.label, color: action.color, confirm: action.confirm, run: fire });
              else fire();
            },
            children: action.label
          },
          `${action.label}-${index}`
        )
      )),
      /* @__PURE__ */ jsx(Button, { variant: "link", size: "sm", disabled, onClick: table.clearSelection, children: "Clear" })
    ] })
  ] });
}
function widthPx(column) {
  return typeof column.width === "number" ? column.width : void 0;
}
function pinOffsets(columns, gutterWidth) {
  const start = /* @__PURE__ */ new Map();
  const end = /* @__PURE__ */ new Map();
  let offset = gutterWidth;
  for (const column of columns) {
    if (column.pin !== "start") break;
    start.set(column.key, offset);
    offset += widthPx(column) ?? 0;
  }
  offset = 0;
  for (let i = columns.length - 1; i >= 0; i -= 1) {
    const column = columns[i];
    if (column.pin !== "end") break;
    end.set(column.key, offset);
    offset += widthPx(column) ?? 0;
  }
  return { start, end };
}
var TREE_LEAD = 28;
var TREE_INDENT = 20;
function Table(props) {
  const {
    table,
    size = "md",
    treatment = "divided",
    dividers = "line",
    rowHover = "highlight",
    title,
    badge,
    description,
    headerActions,
    caption,
    rowActions,
    rowClick = "none",
    toolbar,
    bulkActions,
    pagination = false,
    pageSizeOptions,
    loading = false,
    loadingRows = 5,
    empty,
    error,
    onRetry,
    stickyHeader = false,
    maxHeight,
    responsive = "scroll",
    labels,
    className
  } = props;
  const t = useLabels("table", TABLE_LABELS, labels);
  const { columns, getRowId, expansion, disabledRows, isTree, selectionMode: selection } = table;
  const geometry = SIZE[size];
  const leafColumns = React.useMemo(() => flattenColumns(columns), [columns]);
  const banded = hasColumnGroups(columns);
  const visibleColumns = React.useMemo(
    () => leafColumns.filter((column) => table.columnVisibility[column.key] !== false),
    [leafColumns, table.columnVisibility]
  );
  const hasSelection = selection !== "none";
  const rootRef = React.useRef(null);
  const selectionName = React.useId();
  const expandable = typeof expansion === "function";
  const rowClickSelects = rowClick === "select";
  const rowClickExpands = rowClick === "expand";
  const onRowClick = typeof rowClick === "function" ? rowClick : null;
  const gutterExpander = expandable && !isTree;
  const hasRenderedChildRow = React.useMemo(() => table.rows.some((row) => (table.rowDepth.get(getRowId(row)) ?? 0) > 0), [table, getRowId]);
  const columnSpan = visibleColumns.length + (hasSelection ? 1 : 0) + (gutterExpander ? 1 : 0) + (rowActions ? 1 : 0);
  const gutterWidth = (hasSelection ? size === "sm" ? 36 : 44 : 0) + (gutterExpander ? 40 : 0);
  const offsets = React.useMemo(() => pinOffsets(visibleColumns, gutterWidth), [visibleColumns, gutterWidth]);
  const scrollerRef = React.useRef(null);
  React.useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;
    const sync = () => {
      if (node.scrollWidth - node.clientWidth > 4) node.dataset.overflowing = "";
      else delete node.dataset.overflowing;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [visibleColumns.length]);
  const [pendingAction, setPendingAction] = React.useState(null);
  const showEmpty = !loading && !error && table.rows.length === 0;
  const rowIds = React.useMemo(() => table.rows.map(getRowId), [table.rows, getRowId]);
  const rowNav = useRowKeyboard({
    rowIds,
    isDisabled: React.useCallback(
      (id) => {
        if (!disabledRows) return false;
        const row = table.rows.find((r) => getRowId(r) === id);
        return row ? disabledRows(row) : false;
      },
      [disabledRows, table.rows, getRowId]
    ),
    onToggle: hasSelection ? selection === "single" ? table.selectOnly : table.toggleRow : void 0,
    onExtend: selection === "multiple" ? table.selectRange : void 0,
    enabled: hasSelection || onRowClick !== null
  });
  const slicesRows = table.totalRows > table.rows.length;
  const showPagination = props.pagination === false ? false : Boolean(pagination) || slicesRows;
  const paginationOptions = typeof pagination === "string" ? { variant: pagination } : typeof pagination === "object" ? pagination : {};
  React.useEffect(() => {
    warnPositiveInt("Table", "loadingRows", loadingRows);
    if (rowClickSelects && !hasSelection) {
      devWarn('<Table rowClick="select"> has nothing to select \u2014 pass `selection: "single" | "multiple"` to useTable().');
    }
    if (rowClickExpands && !expandable) {
      devWarn('<Table rowClick="expand"> has nothing to expand \u2014 pass `expansion` to useTable().');
    }
    for (const column of visibleColumns) {
      if (column.pin && widthPx(column) === void 0) {
        devWarn(`<Table> column "${column.key}" is pinned but has no numeric \`width\` \u2014 sticky offsets cannot be computed from an auto width.`);
      }
    }
    for (const entry of columns) {
      if (!isColumnGroup(entry)) continue;
      const shown = entry.columns.filter((c) => table.columnVisibility[c.key] !== false);
      const pinned = shown.filter((c) => c.pin).length;
      if (pinned > 0 && pinned < shown.length) {
        devWarn(
          `<Table> banded header "${String(entry.header)}" straddles the pin boundary \u2014 some of its columns are pinned and some are not, so the band will scroll away from its own leaves. Pin the whole band, or move the pinned column out of it.`
        );
      }
    }
  }, [columns, visibleColumns, table.columnVisibility, loadingRows, rowClickSelects, rowClickExpands, hasSelection, expandable]);
  const pinGutter = visibleColumns[0]?.pin === "start";
  const expanderWidth = gutterExpander ? 40 : 0;
  const renderHeadCell = (column, rowSpan) => {
    const sorted = table.sort?.key === column.key ? table.sort.dir : null;
    const align = column.align ?? "start";
    const pin = column.pin;
    const leadsTree = isTree && column.key === visibleColumns[0]?.key;
    return /* @__PURE__ */ jsx(
      "th",
      {
        scope: "col",
        rowSpan,
        style: {
          width: widthPx(column),
          ...pin === "start" && { left: offsets.start.get(column.key) },
          ...pin === "end" && { right: offsets.end.get(column.key) },
          ...leadsTree && { paddingLeft: `calc(${geometry.pxValue} + ${TREE_LEAD}px)` }
        },
        "aria-sort": sorted ? sorted === "asc" ? "ascending" : "descending" : column.sortable ? "none" : void 0,
        className: cn(
          "relative bg-secondary",
          geometry.px,
          geometry.headPy,
          ALIGN[align],
          column.width === "grow" && "w-full",
          // A cell that spans both banded rows sits in the first one, out of reach of the leaf
          // row's HEAD_DIVIDER — it draws the header's bottom rule itself.
          rowSpan ? HEAD_DIVIDER_CELL : null,
          pin && cn(PIN_BASE, pin === "start" ? PIN_SHADOW_START : PIN_SHADOW_END)
        ),
        children: /* @__PURE__ */ jsxs("span", { className: cn("flex items-center gap-1", ALIGN_FLEX[align]), children: [
          column.sortable ? /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => table.toggleSort(column.key),
              className: cn(
                "flex cursor-pointer items-center gap-1 rounded-sm outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                HEAD_LABEL
              ),
              children: [
                column.header,
                sorted ? /* @__PURE__ */ jsx(ArrowDownIcon, { className: cn(SORT_ICON, sorted === "asc" && "rotate-180") }) : /* @__PURE__ */ jsx(ChevronsUpDownIcon, { className: SORT_ICON })
              ]
            }
          ) : /* @__PURE__ */ jsx("span", { className: HEAD_LABEL, children: column.header }),
          column.tooltip ? /* @__PURE__ */ jsx(TooltipExport, { content: column.tooltip, children: /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              "aria-label": t.columnInfo({ header: typeof column.header === "string" ? column.header : column.key }),
              className: "cursor-pointer text-fg-quaternary hover:text-tertiary",
              children: /* @__PURE__ */ jsx(CircleAlertIcon, { className: "size-4" })
            }
          ) }) : null
        ] })
      },
      column.key
    );
  };
  const renderGutters = (rowSpan) => /* @__PURE__ */ jsxs(Fragment, { children: [
    gutterExpander ? /* @__PURE__ */ jsx(
      "th",
      {
        scope: "col",
        rowSpan,
        style: pinGutter ? { left: 0 } : void 0,
        className: cn("relative w-10 bg-secondary", geometry.gutterPx, rowSpan ? HEAD_DIVIDER_CELL : null, pinGutter && PIN_BASE),
        children: /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.expandColumn })
      }
    ) : null,
    hasSelection ? /* @__PURE__ */ jsx(
      "th",
      {
        scope: "col",
        rowSpan,
        style: pinGutter ? { left: expanderWidth } : void 0,
        className: cn("relative bg-secondary", geometry.selectionWidth, geometry.gutterPx, rowSpan ? HEAD_DIVIDER_CELL : null, pinGutter && PIN_BASE),
        children: selection === "multiple" ? /* @__PURE__ */ jsx(
          Checkbox,
          {
            "aria-label": t.selectAll,
            checked: table.selectionState === "page" || table.selectionState === "all",
            indeterminate: table.selectionOnPage > 0 && table.selectionState !== "page" && table.selectionState !== "all",
            onCheckedChange: () => table.togglePage()
          }
        ) : (
          // `single` has nothing to select-all. UUI renders a checkbox here anyway (its row cell
          // never checks selectionMode) — that is a bug; the honest header for a radio column is
          // an empty one.
          /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.selectColumn })
        )
      }
    ) : null
  ] });
  const body = /* @__PURE__ */ jsxs("table", { className: "w-full border-separate border-spacing-0", "aria-busy": loading || void 0, children: [
    caption ? /* @__PURE__ */ jsx("caption", { className: "sr-only", children: caption }) : null,
    /* @__PURE__ */ jsxs("thead", { className: cn("bg-secondary", stickyHeader && "sticky top-0 z-3"), children: [
      banded ? /* @__PURE__ */ jsxs("tr", { className: geometry.head, children: [
        renderGutters(2),
        columns.map((entry, index) => {
          if (isColumnGroup(entry)) {
            const shown = entry.columns.filter((c) => table.columnVisibility[c.key] !== false);
            if (shown.length === 0) return null;
            const bandPin = shown.every((c) => c.pin === "start") ? "start" : shown.every((c) => c.pin === "end") ? "end" : void 0;
            const bandOffset = bandPin === "start" ? offsets.start.get(shown[0].key) : bandPin === "end" ? offsets.end.get(shown.at(-1).key) : void 0;
            return /* @__PURE__ */ jsx(
              "th",
              {
                scope: "colgroup",
                colSpan: shown.length,
                style: bandPin === "start" ? { left: bandOffset } : bandPin === "end" ? { right: bandOffset } : void 0,
                className: cn(
                  "relative bg-secondary text-left",
                  geometry.px,
                  geometry.headPy,
                  HEAD_LABEL,
                  // NO rule under a band. Adjacent bands sit edge to edge, so a per-band
                  // bottom rule merges with its neighbour's into one anonymous line floating
                  // across mid-header, which then stair-steps down to the header's real bottom
                  // edge at the first unbanded column. The header gets exactly ONE hairline —
                  // its own bottom — and a band's scope is read from its label sitting over
                  // its leaves, the same way the table communicates every other grouping
                  // (it draws no vertical rules either).
                  bandPin && cn(PIN_BASE, bandPin === "start" ? PIN_SHADOW_START : PIN_SHADOW_END)
                ),
                children: entry.header
              },
              `band-${index}`
            );
          }
          return table.columnVisibility[entry.key] === false ? null : renderHeadCell(entry, 2);
        }),
        rowActions ? /* @__PURE__ */ jsx("th", { "aria-hidden": "true", rowSpan: 2, className: cn("relative bg-secondary", HEAD_DIVIDER_CELL) }) : null
      ] }) : null,
      /* @__PURE__ */ jsxs("tr", { className: cn(geometry.head, HEAD_DIVIDER), children: [
        banded ? null : renderGutters(),
        banded ? columns.flatMap(
          (entry) => isColumnGroup(entry) ? entry.columns.filter((c) => table.columnVisibility[c.key] !== false).map((c) => renderHeadCell(c)) : []
        ) : visibleColumns.map((column) => renderHeadCell(column)),
        banded || !rowActions ? null : /* @__PURE__ */ jsx("th", { scope: "col", className: cn("relative bg-secondary", geometry.actionsPx), children: /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.actionsColumn }) })
      ] })
    ] }),
    /* @__PURE__ */ jsx("tbody", { children: loading ? Array.from({ length: loadingRows }, (_, index) => /* @__PURE__ */ jsxs("tr", { className: cn(ROW_BASE, geometry.row, ROW_DIVIDER), children: [
      gutterExpander ? /* @__PURE__ */ jsx("td", { style: pinGutter ? { left: 0 } : void 0, className: cn("relative", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit")) }) : null,
      hasSelection ? /* @__PURE__ */ jsx(
        "td",
        {
          style: pinGutter ? { left: expanderWidth } : void 0,
          className: cn("relative", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit")),
          children: /* @__PURE__ */ jsx(Skeleton, { className: "size-4" })
        }
      ) : null,
      visibleColumns.map((column, columnIndex) => /* @__PURE__ */ jsx(
        "td",
        {
          style: isTree && columnIndex === 0 ? { paddingLeft: `calc(${geometry.pxValue} + ${TREE_LEAD}px)` } : void 0,
          className: cn("relative", geometry.px, geometry.cellPy),
          children: /* @__PURE__ */ jsx(Skeleton, { className: cn("h-4", skeletonWidth(index + columnIndex)) })
        },
        column.key
      )),
      rowActions ? /* @__PURE__ */ jsx("td", { className: cn("relative", geometry.actionsPx), children: /* @__PURE__ */ jsx(Skeleton, { className: "ml-auto h-4 w-12" }) }) : null
    ] }, `skeleton-${index}`)) : error ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: columnSpan, children: /* @__PURE__ */ jsx(TableErrorState, { error, onRetry, t }) }) }) : showEmpty ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: columnSpan, children: empty ?? /* @__PURE__ */ jsx(TableEmptyState, { isFiltered: table.isFiltered, query: table.query, onClearFilters: table.clearFilters, t }) }) }) : table.rows.map((row, rowIndex) => {
      const id = getRowId(row);
      const depth = table.rowDepth.get(id) ?? 0;
      const selected = table.selection.has(id);
      const disabled = disabledRows?.(row) ?? false;
      const striped = rowIndex % 2 === 0;
      const resolved = expansion?.(row);
      const isBranch = expansionChildren(resolved) !== null;
      const detail = expansionDetail(resolved);
      const isOpen = table.expanded.has(id);
      const rowExpandable = Boolean(isBranch || detail);
      const rowClickable = !disabled && (onRowClick !== null || rowClickSelects && hasSelection || rowClickExpands && rowExpandable);
      const activateRow = () => {
        if (onRowClick) onRowClick(row);
        else if (rowClickSelects) (selection === "single" ? table.selectOnly : table.toggleRow)(id);
        else if (rowClickExpands) table.toggleExpanded(id);
      };
      const twisty = rowExpandable ? /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          "aria-label": isOpen ? t.collapseRow : t.expandRow,
          onClick: (event) => {
            event.stopPropagation();
            table.toggleExpanded(id);
          },
          className: "flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-fg-quaternary outline-focus-ring hover:text-primary focus-visible:outline-2",
          children: /* @__PURE__ */ jsx(ChevronRightIcon, { className: cn("size-4 transition-transform", isOpen && "rotate-90") })
        }
      ) : null;
      return /* @__PURE__ */ jsxs(React.Fragment, { children: [
        /* @__PURE__ */ jsxs(
          "tr",
          {
            "data-selected": selected || void 0,
            "aria-selected": hasSelection ? selected : void 0,
            "aria-expanded": rowExpandable ? isOpen : void 0,
            "aria-level": hasRenderedChildRow ? depth + 1 : void 0,
            "data-row-id": id,
            onFocus: () => rowNav.onRowFocus(id),
            onClick: (event) => {
              if (rowNav.onRowPointerDown(id, event.shiftKey)) return;
              if (rowClickable) activateRow();
            },
            tabIndex: rowNav.tabIndexFor(id) ?? (rowClickable && onRowClick ? 0 : void 0),
            onKeyDown: (event) => {
              rowNav.handlerFor(id)?.(event);
              if (event.defaultPrevented) return;
              if (!(rowClickable && onRowClick)) return;
              if (event.target !== event.currentTarget) return;
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              activateRow();
            },
            className: cn(
              ROW_BASE,
              geometry.row,
              treatment === "divided" ? ROW_DIVIDER : striped && ROW_STRIPE,
              // A striped table cannot hover to the stripe's own colour, or half its rows
              // show no feedback.
              selected ? ROW_SELECTED : rowHover === "none" ? void 0 : treatment === "divided" ? ROW_HOVER : ROW_HOVER_STRIPED,
              rowClickable && ROW_CLICKABLE,
              disabled && ROW_DISABLED
            ),
            children: [
              gutterExpander ? /* @__PURE__ */ jsx("td", { style: pinGutter ? { left: 0 } : void 0, className: cn("relative w-10", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit")), children: twisty }) : null,
              hasSelection ? /* @__PURE__ */ jsx(
                "td",
                {
                  style: pinGutter ? { left: expanderWidth } : void 0,
                  className: cn("relative", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit")),
                  onClick: rowClickSelects ? void 0 : (event) => event.stopPropagation(),
                  children: /* @__PURE__ */ jsx("span", { className: "flex items-center", onClick: (event) => event.stopPropagation(), children: selection === "multiple" ? /* @__PURE__ */ jsx(Checkbox, { "aria-label": t.selectRow, checked: selected, disabled, onCheckedChange: () => table.toggleRow(id) }) : /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "radio",
                      name: selectionName,
                      "aria-label": t.selectRow,
                      checked: selected,
                      disabled,
                      onChange: () => table.selectOnly(id),
                      className: "size-4 cursor-pointer accent-bg-brand-solid"
                    }
                  ) })
                }
              ) : null,
              visibleColumns.map((column, columnIndex) => {
                const align = column.align ?? "start";
                const mode = column.overflow ?? "truncate";
                const overflow = overflowClasses(mode, { shrinkRoot: true });
                const pin = column.pin;
                const indent = columnIndex === 0 && depth > 0;
                const leadsTree = isTree && columnIndex === 0;
                const content = mode === "visible" ? cellContent(column, row) : /* @__PURE__ */ jsx("span", { className: cn("block", overflow.label), children: cellContent(column, row) });
                return /* @__PURE__ */ jsx(
                  "td",
                  {
                    style: {
                      width: widthPx(column),
                      ...pin === "start" && { left: offsets.start.get(column.key) },
                      ...pin === "end" && { right: offsets.end.get(column.key) },
                      // Indentation lands on the FIRST cell, never on the row — indenting a
                      // row breaks pinning and striping.
                      ...indent && { paddingLeft: `calc(${geometry.pxValue} + ${depth * TREE_INDENT}px)` }
                    },
                    className: cn(
                      "relative",
                      CELL_TEXT,
                      CELL_FOCUS,
                      geometry.px,
                      geometry.cellPy,
                      ALIGN[align],
                      overflow.root,
                      // `bg-inherit` = the row's own fill, so a frozen column still shows the
                      // hover wash, the stripe and the selected wash (a literal `bg-primary` here
                      // painted over all three).
                      pin && cn(PIN_BASE, "bg-inherit", pin === "start" ? PIN_SHADOW_START : PIN_SHADOW_END)
                    ),
                    children: leadsTree ? /* @__PURE__ */ jsxs("span", { className: cn("flex items-center gap-1", ALIGN_FLEX[align]), children: [
                      twisty ?? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "size-6 shrink-0" }),
                      content
                    ] }) : content
                  },
                  column.key
                );
              }),
              rowActions ? /* @__PURE__ */ jsx("td", { className: cn("relative", geometry.actionsPx), onClick: (event) => event.stopPropagation(), children: /* @__PURE__ */ jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsx(RowActionsCell, { row, actions: rowActions, size, onConfirm: setPendingAction, t }) }) }) : null
            ]
          }
        ),
        detail && isOpen ? (
          // Takes its PARENT's stripe value, which is why the stripe is computed from the
          // row index above: it could never be inherited through `odd:`, because this row is
          // itself a `<tbody>` child and would have taken the next value in the cadence.
          /* @__PURE__ */ jsx("tr", { className: cn(ROW_BASE, treatment === "divided" ? ROW_DIVIDER : striped && ROW_STRIPE), children: /* @__PURE__ */ jsx("td", { colSpan: columnSpan, className: cn("relative bg-secondary", geometry.px, geometry.cellPy), children: detail }) })
        ) : null
      ] }, id);
    }) })
  ] });
  return /* @__PURE__ */ jsxs("div", { ref: rootRef, className: cn(SHELL, className), children: [
    title || description || headerActions ? /* @__PURE__ */ jsxs(
      "div",
      {
        className: cn(
          "flex flex-col items-start gap-4 px-4 md:flex-row md:items-center",
          ruleEdge(dividers, "bottom"),
          geometry.cardPy,
          size === "sm" ? "md:px-5" : "md:px-6"
        ),
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-1 flex-col gap-0.5", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              title ? /* @__PURE__ */ jsx("h2", { className: "text-md font-semibold text-primary", children: title }) : null,
              badge === null || badge === void 0 ? null : React.isValidElement(badge) ? badge : /* @__PURE__ */ jsx(Badge, { size: "sm", variant: "outline", children: badge })
            ] }),
            description ? /* @__PURE__ */ jsx("p", { className: "text-sm text-tertiary", children: description }) : null
          ] }),
          headerActions
        ]
      }
    ) : null,
    toolbar || bulkActions && bulkActions.length > 0 ? /* @__PURE__ */ jsx(
      TableToolbarBar,
      {
        dividers,
        t,
        table,
        columns: leafColumns,
        toolbar,
        bulkActions,
        size,
        disabled: loading,
        onConfirm: setPendingAction,
        rootRef
      }
    ) : null,
    responsive === "cards" ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("div", { className: "hidden md:block", children: /* @__PURE__ */ jsx(
        ScrollView,
        {
          axis: stickyHeader ? "both" : "horizontal",
          viewportRef: scrollerRef,
          viewportClassName: SCROLLER_VIEWPORT,
          viewportStyle: maxHeight ? { maxHeight } : void 0,
          children: body
        }
      ) }),
      /* @__PURE__ */ jsx("div", { className: "md:hidden", children: /* @__PURE__ */ jsx(
        TableCardStack,
        {
          table,
          t,
          dividers,
          columns: visibleColumns,
          getRowId,
          size,
          selection,
          rowActions,
          expansion,
          rowClick,
          disabledRows,
          loading,
          loadingRows,
          onConfirm: setPendingAction,
          error,
          onRetry,
          empty
        }
      ) })
    ] }) : /* @__PURE__ */ jsx(
      ScrollView,
      {
        axis: stickyHeader ? "both" : "horizontal",
        viewportRef: scrollerRef,
        viewportClassName: SCROLLER_VIEWPORT,
        viewportStyle: maxHeight ? { maxHeight } : void 0,
        children: body
      }
    ),
    showPagination ? /* @__PURE__ */ jsx("div", { className: cn("px-4 py-3", ruleEdge(dividers, "top"), size === "sm" ? "md:px-5" : "md:px-6"), children: /* @__PURE__ */ jsx(
      Pagination,
      {
        ...paginationOptions,
        variant: paginationOptions.variant ?? "numbered",
        page: table.page,
        pageCount: table.pageCount,
        onPageChange: table.setPage,
        pageSize: table.pageSize,
        pageSizeOptions,
        onPageSizeChange: table.setPageSize,
        totalItems: table.totalRows,
        disabled: loading
      }
    ) }) : null,
    pendingAction ? /* @__PURE__ */ jsx(ConfirmAction, { action: pendingAction, onClose: () => setPendingAction(null), t }) : null
  ] });
}

export { Table, expansionChildren, expansionDetail, flattenColumns, hasColumnGroups, isColumnGroup, useTable };
//# sourceMappingURL=chunk-DD5KJVFV.js.map
//# sourceMappingURL=chunk-DD5KJVFV.js.map