import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnPositiveInt } from "../../lib/dev-warn";
import { overflowClasses, type OverflowMode } from "../../lib/overflow";
import { SkeletonBar, skeletonWidth } from "../../lib/skeleton";
import { Badge } from "../badge/Badge";
import { Callout } from "../callout/Callout";
import { Checkbox } from "../checkbox/Checkbox";
import { AlertCircleIcon, ArrowDownIcon, ChevronRightIcon, ChevronsUpDownIcon, InboxIcon } from "../icons";
import { Pagination, type PaginationVariant } from "../pagination/Pagination";
import { Tooltip } from "../tooltip/Tooltip";

import { TableCardStack } from "./cards";
import { cellContent, ConfirmAction, RowActionsCell, type PendingConfirm } from "./cells";
import {
  expansionChildren,
  expansionDetail,
  flattenColumns,
  hasColumnGroups,
  isColumnGroup,
  type BulkAction,
  type ExpansionResolver,
  type RowActions,
  type TableColumn,
  type TableColumns,
  type TableSort,
  type TableToolbar,
} from "./columns";
import {
  ALIGN,
  ALIGN_FLEX,
  CELL_FOCUS,
  CELL_TEXT,
  HEAD_DIVIDER,
  HEAD_LABEL,
  PIN_BASE,
  PIN_SHADOW_END,
  PIN_SHADOW_START,
  ROW_BASE,
  ROW_CLICKABLE,
  ROW_DISABLED,
  ROW_DIVIDER,
  ROW_HOVER,
  ROW_SELECTED,
  ROW_STRIPED,
  SHELL,
  SIZE,
  SORT_ICON,
  type TableSize,
  type TableTreatment,
} from "./shared";
import { TableToolbarBar } from "./toolbar";
import { useTable, type UseTableResult } from "./use-table";

/** How a table collapses when it is wider than its container. ONE union, not a `mobileCards`
 *  boolean: `scroll` is a real named member and the default, and a third strategy can join
 *  without turning into a boolean pair. */
export type TableResponsive = "scroll" | "cards";

export interface TableProps<Row, K extends string = string> {
  rows: readonly Row[];
  columns: TableColumns<Row, K>;
  /** Stable row identity — drives selection, expansion and React keys. */
  getRowId: (row: Row) => string;

  /** `sm` (36px header / 56px rows) · `md` (44 / 72). @default "md" */
  size?: TableSize;
  /** Hairline dividers, or alternating fills. @default "divided" */
  treatment?: TableTreatment;

  /* ── card chrome ─────────────────────────────────────────────────────────── */
  title?: React.ReactNode;
  /** A count chip beside the title. A bare string/number is wrapped in a `<Badge>`. */
  badge?: React.ReactNode;
  description?: React.ReactNode;
  /** Trailing slot in the card header — Export, New… */
  headerActions?: React.ReactNode;
  /** Accessible caption, rendered visually hidden. */
  caption?: string;

  /* ── behaviour ───────────────────────────────────────────────────────────── */
  /** @default "none" */
  selection?: "none" | "single" | "multiple";
  rowActions?: RowActions<Row>;
  onRowClick?: (row: Row) => void;
  disabledRows?: (row: Row) => boolean;
  /** Per row: `{ children }` for a tree branch, `{ detail }` for a panel, `null` for a leaf. */
  expansion?: ExpansionResolver<Row>;

  toolbar?: TableToolbar;
  bulkActions?: readonly BulkAction[];

  /** Renders a `<Pagination>` footer. @default false */
  pagination?: boolean | PaginationVariant;

  /* ── states ──────────────────────────────────────────────────────────────── */
  loading?: boolean;
  /** @default 5 */
  loadingRows?: number;
  /** Replaces the default empty `<Callout>`. */
  empty?: React.ReactNode;
  /** Replaces the body entirely. A string becomes an error-tone `Callout`. */
  error?: React.ReactNode;
  onRetry?: () => void;

  /* ── wide + narrow ───────────────────────────────────────────────────────── */
  stickyHeader?: boolean;
  /** Scroller height in CSS pixels — what makes `stickyHeader` mean anything. */
  maxHeight?: number;
  /** @default "scroll" */
  responsive?: TableResponsive;

  /* ── state (uncontrolled unless a `table` is supplied) ────────────────────── */
  /**
   * Share a `useTable()` instance. Omit and the table creates and owns one — which is what makes
   * `<Table rows columns getRowId />` work with no wiring at all. Pass one when a toolbar, a URL
   * sync, or a server fetch needs to read the same state.
   */
  table?: UseTableResult<Row, K>;
  defaultSort?: NoInfer<TableSort<K>>;
  defaultPageSize?: number;
  /** Server-side: render exactly the rows given and only emit intent. */
  manual?: boolean;
  rowCount?: number;

  /** Layout/spacing only. Never restyles internals. */
  className?: string;
}

/* ────────────────────────────────────────────────────────────── cell plumbing */

/**
 * Sticky offsets for the pinned runs.
 *
 * Only a CONTIGUOUS run at each edge can pin — anything else produces overlapping sticky cells
 * with no coherent offset. Offsets accumulate from declared `width`s, which is why a pinned
 * column needs one: `sticky` cannot resolve an `auto` width into a left/right value.
 */
function pinOffsets<Row, K extends string>(
  columns: readonly TableColumn<Row, K>[],
  gutterWidth: number
): { start: Map<string, number>; end: Map<string, number> } {
  const start = new Map<string, number>();
  const end = new Map<string, number>();

  let offset = gutterWidth;
  for (const column of columns) {
    if (column.pin !== "start") break;
    start.set(column.key, offset);
    offset += column.width ?? 0;
  }

  offset = 0;
  for (let i = columns.length - 1; i >= 0; i -= 1) {
    const column = columns[i]!;
    if (column.pin !== "end") break;
    end.set(column.key, offset);
    offset += column.width ?? 0;
  }

  return { start, end };
}

/* ─────────────────────────────────────────────────────────────────── the table */

/**
 * A data table: `columns` describe the shape, `rows` are your own objects.
 *
 * Uncontrolled by default — sorting, filtering, selection and pagination all work with no wiring.
 * For a server-side backend pass `manual` plus a shared `useTable()` instance and receive the
 * intent instead. Either way the state invariants (page resets on filter, clamps when the set
 * shrinks, selection clears when the scope changes) are handled once, in `useTable`.
 */
export function Table<Row, K extends string = string>(props: TableProps<Row, K>) {
  // A conditional COMPONENT, not a conditional hook: when the caller supplies a `table` we must
  // not build a second engine over the same rows, and hooks cannot be skipped.
  return props.table ? <TableView {...props} table={props.table} /> : <SelfManagedTable {...props} />;
}

Table.displayName = "Table";

function SelfManagedTable<Row, K extends string>(props: TableProps<Row, K>) {
  const table = useTable<Row, K>({
    rows: props.rows,
    columns: props.columns,
    getRowId: props.getRowId,
    expansion: props.expansion,
    // Selection must agree with what the table renders as interactive.
    disabledRows: props.disabledRows,
    defaultSort: props.defaultSort,
    defaultPageSize: props.defaultPageSize,
    manual: props.manual,
    rowCount: props.rowCount,
    paginate: Boolean(props.pagination),
  });
  return <TableView {...props} table={table} />;
}

function TableView<Row, K extends string>(props: TableProps<Row, K> & { table: UseTableResult<Row, K> }) {
  const {
    columns,
    getRowId,
    size = "md",
    treatment = "divided",
    title,
    badge,
    description,
    headerActions,
    caption,
    selection = "none",
    rowActions,
    onRowClick,
    disabledRows,
    expansion,
    toolbar,
    bulkActions,
    pagination = false,
    loading = false,
    loadingRows = 5,
    empty,
    error,
    onRetry,
    stickyHeader = false,
    maxHeight,
    responsive = "scroll",
    table,
    className,
  } = props;

  const geometry = SIZE[size];
  const leafColumns = React.useMemo(() => flattenColumns(columns), [columns]);
  const banded = hasColumnGroups(columns);

  const visibleColumns = React.useMemo(
    () => leafColumns.filter((column) => table.columnVisibility[column.key] !== false),
    [leafColumns, table.columnVisibility]
  );

  const hasSelection = selection !== "none";
  /* The table's outer element. Escape-to-clear is a document listener (a mode needs an exit that
   * works without hunting for a button), and this is what lets it tell "the user is working in this
   * table" from "the user pressed Escape somewhere else entirely". */
  const rootRef = React.useRef<HTMLDivElement>(null);
  /* ONE radio group per table. Without a shared `name` each `<input type="radio">` is its own group
   * of one: a screen reader announces every row as "radio button, 1 of 1", arrow keys — the entire
   * interaction model of a radio group — do nothing, and every row is a separate tab stop instead of
   * the group being one stop that lands on the checked row. Grouping is what makes it a CHOICE. */
  const selectionName = React.useId();
  const expandable = typeof expansion === "function";
  /**
   * Whether any CHILD row is currently rendered. Drives `aria-level` only — deliberately not a role.
   *
   * This used to flip the table's role to `treegrid` whenever a branch was expanded, which was wrong
   * twice over. It was UNSTABLE: the role changed under assistive tech mid-interaction, forcing it to
   * rebuild its table model and losing the user's cursor at the exact moment they pressed Enter to
   * expand. And it was UNEARNED: `treegrid` is a composite widget whose contract is two-dimensional
   * arrow-key navigation over roving tabindex, and none of that exists here — rows are not focusable
   * and nothing handles a keydown. Claiming it made things worse than the plain table, because AT
   * drops out of browse mode on entering a treegrid and then finds the arrow keys do nothing.
   *
   * A native table with `aria-expanded` + `aria-level` on its rows is honest about what it is.
   */
  const hasRenderedChildRow = React.useMemo(() => table.rows.some((row) => (table.rowDepth.get(getRowId(row)) ?? 0) > 0), [table, getRowId]);

  /* Recomputed from the VISIBLE columns every render — a stale colSpan after a visibility toggle
   * is the classic bug in a table with detail rows. */
  const columnSpan = visibleColumns.length + (hasSelection ? 1 : 0) + (expandable ? 1 : 0) + (rowActions ? 1 : 0);
  const gutterWidth = (hasSelection ? (size === "sm" ? 36 : 44) : 0) + (expandable ? 40 : 0);
  const offsets = React.useMemo(() => pinOffsets(visibleColumns, gutterWidth), [visibleColumns, gutterWidth]);

  /* A pinned edge shadow only means anything while the scroller is actually clipping. A
   * ResizeObserver flags the scroller; pinned cells read it through a group selector — so a
   * narrow table shows no shadow at all rather than a permanent fake edge. */
  const scrollerRef = React.useRef<HTMLDivElement>(null);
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

  const [pendingAction, setPendingAction] = React.useState<PendingConfirm | null>(null);
  const showEmpty = !loading && !error && table.rows.length === 0;

  /**
   * Never hide rows without a control to reach them.
   *
   * `useTable` defaults `paginate: true`, while `<Table>` derives it from the `pagination` prop and
   * defaults to false. So the mode the docs RECOMMEND — share a `useTable()` for a toolbar or a URL
   * sync — rendered rows 1-10 of 500 with no footer and no warning: 490 rows silently unreachable.
   * The two halves disagreeing is the bug; the invariant is that a sliced table always shows its
   * pager. An explicit `pagination={false}` still wins, so opting out stays possible.
   */
  // Read the RAW prop, not the defaulted local: `pagination = false` in the destructure above makes
  // "omitted" and "explicitly false" indistinguishable, and only the latter should suppress a pager
  // over hidden rows.
  const slicesRows = table.totalRows > table.rows.length;
  const showPagination = props.pagination === false ? false : Boolean(pagination) || slicesRows;

  /* Pinning constraints the type cannot express. A pinned column with no width gets a wrong sticky
   * offset, and a BAND that straddles the pin boundary renders incoherently: its leaf freezes while
   * the band header above it scrolls away, so the two disagree about which column they describe. */
  React.useEffect(() => {
    // `loadingRows` feeds `Array.from({ length })`: 0 renders a header over an empty tbody while
    // `showEmpty` is suppressed by `loading`, so the table reads as broken rather than as busy.
    warnPositiveInt("Table", "loadingRows", loadingRows);
    for (const column of visibleColumns) {
      if (column.pin && column.width === undefined) {
        devWarn(`<Table> column "${column.key}" is pinned but has no \`width\` — sticky offsets cannot be computed from an auto width.`);
      }
    }
    for (const entry of columns) {
      if (!isColumnGroup(entry)) continue;
      const shown = entry.columns.filter((c) => table.columnVisibility[c.key] !== false);
      const pinned = shown.filter((c) => c.pin).length;
      if (pinned > 0 && pinned < shown.length) {
        devWarn(
          `<Table> banded header "${String(entry.header)}" straddles the pin boundary — some of its columns are pinned and some are not, so the band will scroll away from its own leaves. Pin the whole band, or move the pinned column out of it.`
        );
      }
    }
  }, [columns, visibleColumns, table.columnVisibility, loadingRows]);

  /** One leaf header cell — shared by the banded and unbanded header rows so a sort button, a
   *  tooltip and a pin behave identically wherever the column happens to sit. */
  const renderHeadCell = (column: TableColumn<Row, K>, rowSpan?: number) => {
    const sorted = table.sort?.key === column.key ? table.sort.dir : null;
    const align = column.align ?? "start";
    const pin = column.pin;
    return (
      <th
        key={column.key}
        scope="col"
        rowSpan={rowSpan}
        style={{
          width: column.width,
          ...(pin === "start" && { left: offsets.start.get(column.key) }),
          ...(pin === "end" && { right: offsets.end.get(column.key) }),
        }}
        aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : column.sortable ? "none" : undefined}
        className={cn(
          "relative bg-bg-subtle",
          geometry.px,
          geometry.headPy,
          ALIGN[align],
          column.grow && "w-full",
          pin && cn(PIN_BASE, pin === "start" ? PIN_SHADOW_START : PIN_SHADOW_END)
        )}
      >
        <span className={cn("flex items-center gap-1", ALIGN_FLEX[align])}>
          {column.sortable ? (
            <button
              type="button"
              onClick={() => table.toggleSort(column.key)}
              className={cn(
                "flex cursor-pointer items-center gap-1 rounded-xs outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                HEAD_LABEL
              )}
            >
              {column.header}
              {sorted ? <ArrowDownIcon className={cn(SORT_ICON, sorted === "asc" && "rotate-180")} /> : <ChevronsUpDownIcon className={SORT_ICON} />}
            </button>
          ) : (
            <span className={HEAD_LABEL}>{column.header}</span>
          )}

          {column.tooltip ? (
            <Tooltip content={column.tooltip}>
              <button
                type="button"
                aria-label={`About ${typeof column.header === "string" ? column.header : column.key}`}
                className="cursor-pointer text-fg-quaternary hover:text-fg-muted"
              >
                <AlertCircleIcon className="size-4" />
              </button>
            </Tooltip>
          ) : null}
        </span>
      </th>
    );
  };

  const gutters = (
    <>
      {expandable ? (
        <th scope="col" className={cn("relative w-10 bg-bg-subtle", geometry.gutterPx)}>
          <span className="sr-only">Expand</span>
        </th>
      ) : null}
      {hasSelection ? (
        <th scope="col" className={cn("relative bg-bg-subtle", geometry.selectionWidth, geometry.gutterPx)}>
          {selection === "multiple" ? (
            <Checkbox
              aria-label="Select all rows on this page"
              checked={table.selectionState === "page" || table.selectionState === "all"}
              indeterminate={table.selectionState === "some"}
              onCheckedChange={() => table.togglePage()}
            />
          ) : (
            // `single` has nothing to select-all. UUI renders a checkbox here anyway (its row cell
            // never checks selectionMode) — that is a bug; the honest header for a radio column is
            // an empty one.
            <span className="sr-only">Select</span>
          )}
        </th>
      ) : null}
    </>
  );

  const body = (
    <table className="w-full border-separate border-spacing-0" aria-busy={loading || undefined}>
      {caption ? <caption className="sr-only">{caption}</caption> : null}

      <thead className={cn("bg-bg-subtle", stickyHeader && "sticky top-0 z-3")}>
        {banded ? (
          <tr className={geometry.head}>
            {gutters}
            {columns.map((entry, index) => {
              if (isColumnGroup(entry)) {
                const shown = entry.columns.filter((c) => table.columnVisibility[c.key] !== false);
                // Hiding every leaf of a band hides the band with them.
                if (shown.length === 0) return null;
                return (
                  <th key={`band-${index}`} colSpan={shown.length} className={cn("relative bg-bg-subtle text-left", geometry.px, geometry.headPy, HEAD_LABEL)}>
                    {entry.header}
                  </th>
                );
              }
              // A standalone column has no band above it, so its header spans both rows.
              return table.columnVisibility[entry.key] === false ? null : renderHeadCell(entry, 2);
            })}
            {rowActions ? <th aria-hidden="true" rowSpan={2} className="bg-bg-subtle" /> : null}
          </tr>
        ) : null}

        <tr className={cn(geometry.head, HEAD_DIVIDER)}>
          {banded ? null : gutters}
          {banded
            ? columns.flatMap((entry) =>
                isColumnGroup(entry) ? entry.columns.filter((c) => table.columnVisibility[c.key] !== false).map((c) => renderHeadCell(c)) : []
              )
            : visibleColumns.map((column) => renderHeadCell(column))}
          {banded || !rowActions ? null : (
            <th scope="col" className={cn("relative bg-bg-subtle", geometry.actionsPx)}>
              <span className="sr-only">Actions</span>
            </th>
          )}
        </tr>
      </thead>

      <tbody>
        {loading ? (
          Array.from({ length: loadingRows }, (_, index) => (
            <tr key={`skeleton-${index}`} className={cn(ROW_BASE, geometry.row, ROW_DIVIDER)}>
              {expandable ? <td className={cn("relative", geometry.gutterPx)} /> : null}
              {hasSelection ? (
                <td className={cn("relative", geometry.gutterPx)}>
                  <SkeletonBar className="size-4" />
                </td>
              ) : null}
              {visibleColumns.map((column, columnIndex) => (
                <td key={column.key} className={cn("relative", geometry.px, geometry.cellPy)}>
                  <SkeletonBar className={cn("h-4", skeletonWidth(index + columnIndex))} />
                </td>
              ))}
              {rowActions ? (
                <td className={cn("relative", geometry.actionsPx)}>
                  <SkeletonBar className="ml-auto h-4 w-12" />
                </td>
              ) : null}
            </tr>
          ))
        ) : error ? (
          <tr>
            <td colSpan={columnSpan}>
              {typeof error === "string" ? (
                <Callout
                  tone="error"
                  icon={<AlertCircleIcon />}
                  title={error}
                  description="The data could not be loaded."
                  actions={onRetry ? [{ label: "Try again", onClick: onRetry, variant: "primary" }] : undefined}
                />
              ) : (
                error
              )}
            </td>
          </tr>
        ) : showEmpty ? (
          <tr>
            <td colSpan={columnSpan}>
              {empty ?? (
                // "Nothing matched" and "there is nothing here" are different messages, and
                // offering "Clear filters" when nothing is filtered would be nonsense.
                <Callout
                  icon={<InboxIcon />}
                  title={table.isFiltered ? "No matching results" : "Nothing here yet"}
                  // Three states, not two. `isFiltered` is also true for a filter chip with NO typed
                  // query, and quoting an empty string there would read as a bug — so the query is
                  // only named when there is one.
                  description={
                    !table.isFiltered
                      ? "Rows will appear here once there is data."
                      : table.query.trim()
                        ? `Your search “${table.query.trim()}” did not match any rows. Try a different search, or clear the filters.`
                        : "Try a different search, or clear the filters to see everything."
                  }
                  actions={table.isFiltered ? [{ label: "Clear filters", onClick: table.clearFilters }] : undefined}
                />
              )}
            </td>
          </tr>
        ) : (
          table.rows.map((row) => {
            const id = getRowId(row);
            const depth = table.rowDepth.get(id) ?? 0;
            const selected = table.selection.has(id);
            const disabled = disabledRows?.(row) ?? false;
            // One predicate for the cursor, the tab stop, the key handler and the click, so the
            // affordance and the ability to use it can never disagree again.
            const rowClickable = Boolean(onRowClick) && !disabled;
            const resolved = expansion?.(row);
            const isBranch = expansionChildren(resolved) !== null;
            const detail = expansionDetail(resolved);
            const isOpen = table.expanded.has(id);

            return (
              <React.Fragment key={id}>
                <tr
                  data-selected={selected || undefined}
                  aria-selected={hasSelection ? selected : undefined}
                  aria-expanded={isBranch || detail ? isOpen : undefined}
                  aria-level={hasRenderedChildRow ? depth + 1 : undefined}
                  onClick={rowClickable ? () => onRowClick?.(row) : undefined}
                  // WCAG 2.1.1: `onClick` on a `<tr>` with no `tabIndex` and no key handler is
                  // MOUSE-ONLY, and `cursor-pointer` advertised it to mouse users alone. There was no
                  // other way to trigger the action — a row-click table is usually "open this
                  // record", so the primary action of the whole table was unreachable by keyboard.
                  tabIndex={rowClickable ? 0 : undefined}
                  onKeyDown={
                    rowClickable
                      ? (event) => {
                          // Only when the ROW itself has focus. Cells hold checkboxes, the expand
                          // twisty and the row-action menu; without this guard, Space on a checkbox
                          // would toggle it AND open the record, and Enter on the menu trigger would
                          // do both. `event.target` is the deepest element, so comparing it to
                          // `currentTarget` is what "the row, not something in it" means here.
                          if (event.target !== event.currentTarget) return;
                          if (event.key !== "Enter" && event.key !== " ") return;
                          // Space scrolls the page otherwise, and Enter inside a form would submit.
                          event.preventDefault();
                          onRowClick?.(row);
                        }
                      : undefined
                  }
                  className={cn(
                    ROW_BASE,
                    geometry.row,
                    treatment === "divided" ? ROW_DIVIDER : ROW_STRIPED,
                    selected ? ROW_SELECTED : ROW_HOVER,
                    rowClickable && ROW_CLICKABLE,
                    disabled && ROW_DISABLED
                  )}
                >
                  {expandable ? (
                    <td className={cn("relative w-10", geometry.gutterPx)}>
                      {isBranch || detail ? (
                        <button
                          type="button"
                          aria-label={isOpen ? "Collapse row" : "Expand row"}
                          onClick={(event) => {
                            event.stopPropagation();
                            table.toggleExpanded(id);
                          }}
                          className="flex size-6 cursor-pointer items-center justify-center rounded-xs text-fg-quaternary outline-ring hover:text-fg focus-visible:outline-2"
                        >
                          <ChevronRightIcon className={cn("size-4 transition-transform", isOpen && "rotate-90")} />
                        </button>
                      ) : null}
                    </td>
                  ) : null}

                  {hasSelection ? (
                    <td className={cn("relative", geometry.gutterPx)} onClick={(event) => event.stopPropagation()}>
                      {selection === "multiple" ? (
                        <Checkbox aria-label="Select row" checked={selected} disabled={disabled} onCheckedChange={() => table.toggleRow(id)} />
                      ) : (
                        <input
                          type="radio"
                          name={selectionName}
                          aria-label="Select row"
                          checked={selected}
                          disabled={disabled}
                          onChange={() => table.selectOnly(id)}
                          className="size-4 cursor-pointer accent-[var(--color-bg-brand)]"
                        />
                      )}
                    </td>
                  ) : null}

                  {visibleColumns.map((column, columnIndex) => {
                    const align = column.align ?? "start";
                    const mode: OverflowMode = column.overflow ?? "truncate";
                    const overflow = overflowClasses(mode, { shrinkRoot: true });
                    const pin = column.pin;
                    const indent = columnIndex === 0 && depth > 0;
                    return (
                      <td
                        key={column.key}
                        style={{
                          width: column.width,
                          ...(pin === "start" && { left: offsets.start.get(column.key) }),
                          ...(pin === "end" && { right: offsets.end.get(column.key) }),
                          // Indentation lands on the FIRST cell, never on the row — indenting a
                          // row breaks pinning and striping.
                          ...(indent && { paddingLeft: `calc(${size === "sm" ? "1.25rem" : "1.5rem"} + ${depth * 20}px)` }),
                        }}
                        className={cn(
                          "relative",
                          CELL_TEXT,
                          CELL_FOCUS,
                          geometry.px,
                          geometry.cellPy,
                          ALIGN[align],
                          overflow.root,
                          pin && cn(PIN_BASE, selected ? "bg-bg-brand-soft" : "bg-bg", pin === "start" ? PIN_SHADOW_START : PIN_SHADOW_END)
                        )}
                      >
                        {mode === "visible" ? cellContent(column, row) : <span className={cn("block", overflow.label)}>{cellContent(column, row)}</span>}
                      </td>
                    );
                  })}

                  {rowActions ? (
                    <td className={cn("relative", geometry.actionsPx)} onClick={(event) => event.stopPropagation()}>
                      <div className="flex justify-end">
                        <RowActionsCell row={row} config={rowActions} size={size} onConfirm={setPendingAction} />
                      </div>
                    </td>
                  ) : null}
                </tr>

                {detail && isOpen ? (
                  // The detail row inherits its parent's stripe so the zebra cadence is unbroken.
                  <tr className={cn(ROW_BASE, treatment === "divided" ? ROW_DIVIDER : ROW_STRIPED)}>
                    <td colSpan={columnSpan} className={cn("relative bg-bg-subtle", geometry.px, geometry.cellPy)}>
                      {detail}
                    </td>
                  </tr>
                ) : null}
              </React.Fragment>
            );
          })
        )}
      </tbody>
    </table>
  );

  return (
    <div ref={rootRef} className={cn(SHELL, className)}>
      {title || description || headerActions ? (
        <div
          className={cn(
            "flex flex-col items-start gap-4 border-b border-border px-4 md:flex-row md:items-center",
            geometry.cardPy,
            size === "sm" ? "md:px-5" : "md:px-6"
          )}
        >
          <div className="flex flex-1 flex-col gap-0.5">
            <div className="flex items-center gap-2">
              {title ? <h2 className="text-md font-semibold text-fg">{title}</h2> : null}
              {badge === null || badge === undefined ? null : React.isValidElement(badge) ? (
                badge
              ) : (
                <Badge size="sm" variant="outline">
                  {badge}
                </Badge>
              )}
            </div>
            {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
          </div>
          {headerActions}
        </div>
      ) : null}

      {toolbar || (bulkActions && bulkActions.length > 0) ? (
        <TableToolbarBar
          table={table}
          columns={leafColumns}
          toolbar={toolbar}
          bulkActions={bulkActions}
          size={size}
          disabled={loading}
          onConfirm={setPendingAction}
          rootRef={rootRef}
        />
      ) : null}

      {responsive === "cards" ? (
        <>
          {/* Two render paths, one live at a time — a <table> cannot become a card stack without
              `display:block` on tr/td, which destroys the a11y tree. Rendering both and hiding one
              would double every `cell` call and duplicate ids. */}
          <div className="hidden md:block">
            <div
              ref={scrollerRef}
              className={cn("group/scroller relative overflow-x-auto", stickyHeader && "overflow-y-auto")}
              style={maxHeight ? { maxHeight } : undefined}
            >
              {body}
            </div>
          </div>
          <div className="md:hidden">
            <TableCardStack
              table={table}
              columns={visibleColumns}
              getRowId={getRowId}
              size={size}
              selection={selection}
              rowActions={rowActions}
              expansion={expansion}
              onRowClick={onRowClick}
              disabledRows={disabledRows}
              loading={loading}
              loadingRows={loadingRows}
              onConfirm={setPendingAction}
            />
          </div>
        </>
      ) : (
        <div
          ref={scrollerRef}
          className={cn("group/scroller relative overflow-x-auto", stickyHeader && "overflow-y-auto")}
          style={maxHeight ? { maxHeight } : undefined}
        >
          {body}
        </div>
      )}

      {showPagination ? (
        <div className={cn("border-t border-border px-4 py-3", size === "sm" ? "md:px-5" : "md:px-6")}>
          <Pagination
            variant={typeof pagination === "string" ? pagination : "numbered"}
            page={table.page}
            pageCount={table.pageCount}
            onPageChange={table.setPage}
            pageSize={table.pageSize}
            onPageSizeChange={table.setPageSize}
            totalItems={table.totalRows}
            disabled={loading}
          />
        </div>
      ) : null}

      {pendingAction ? <ConfirmAction action={pendingAction} onClose={() => setPendingAction(null)} /> : null}
    </div>
  );
}

export { type TableSize, type TableTreatment } from "./shared";
export { useTable, type UseTableResult } from "./use-table";
