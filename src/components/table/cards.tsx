import * as React from "react";

import { cn } from "../../lib/cn";
import { type PanelDividers } from "../../lib/panel";
import { ruleEdge } from "../../lib/rule";
import { skeletonWidth } from "../../lib/skeleton";
import { Checkbox } from "../checkbox/Checkbox";
import { ChevronRightIcon } from "../icons/core";
import { Skeleton } from "../skeleton/Skeleton";

// The SAME helpers the table path uses — one implementation, so a cell can never say one thing
// on desktop and another on a phone.
import { RowActionsCell as CardActions, TableEmptyState, TableErrorState, cellContent as cellValue, type PendingConfirm } from "./cells";
import { expansionChildren, expansionDetail } from "./columns";

import type { ExpansionResolver, RowActions, TableColumn, TableRowClick } from "./columns";
import type { TableLabelReader } from "./labels";
import type { TableSize } from "./shared";
import type { UseTableResult } from "./use-table";

/**
 * The narrow-viewport rendering: one stacked label/value card per row.
 *
 * Neither reference has this — Untitled UI hand-writes `md:hidden xl:table-cell` per column per
 * demo, and hw45 only scrolls horizontally. A 12-column table on a phone is unusable either way.
 *
 * It is a genuinely SECOND render path, not CSS: a `<table>` cannot become a card stack without
 * `display: block` on `tr`/`td`, which destroys the table semantics and the accessibility tree.
 * So this emits a real `<ul>`/`<li>` list. Only one path is mounted at a time — rendering both
 * and hiding one would double every `cell` call and duplicate every id.
 *
 * Crucially it reuses the SAME `cell` renderers and the SAME `useTable` state, so there is one
 * source of truth and no `cardCell` prop can ever exist to drift from the table one.
 */
export interface TableCardStackProps<Row, K extends string> {
  table: UseTableResult<Row, K>;
  /** The resolved label reader, threaded from `<Table>` — see `./labels`. */
  t: TableLabelReader;
  columns: readonly TableColumn<Row, K>[];
  getRowId: (row: Row) => string;
  size: TableSize;
  /** How the card stack's chrome seams are drawn — the table's `dividers`, threaded down.
   *  Optional with a default because this stack is rendered directly by tests. */
  dividers?: PanelDividers;
  selection: "none" | "single" | "multiple";
  rowActions?: RowActions<Row>;
  expansion?: ExpansionResolver<Row>;
  /** The SAME union the desktop table resolves, so a card and a row can't answer a tap differently.
   *  The hit target is the card's primary line (its heading) — not the whole `<li>`, which also
   *  holds the checkbox, the chevron and the row-action buttons. */
  rowClick: TableRowClick<Row>;
  disabledRows?: (row: Row) => boolean;
  loading?: boolean;
  loadingRows?: number;
  /** Load failure + retry, and the caller's own empty node — the SAME states the desktop table
   *  renders. Absent here until now, so a failed fetch on a phone was a blank region. */
  error?: React.ReactNode;
  onRetry?: () => void;
  empty?: React.ReactNode;
  onConfirm: (action: PendingConfirm) => void;
}

function label<Row, K extends string>(column: TableColumn<Row, K>): React.ReactNode {
  return column.header ?? column.key;
}

export function TableCardStack<Row, K extends string>(props: TableCardStackProps<Row, K>) {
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
    t,
  } = props;

  // `cardPriority: "primary"` promotes a column into the card's title row (the name/avatar cell);
  // `"hidden"` drops it from cards only. Falling back to the first column means a card always has
  // a heading even when nobody set the field.
  const primary = columns.find((column) => column.cardPriority === "primary") ?? columns[0];
  const body = columns.filter((column) => column !== primary && column.cardPriority !== "hidden");

  const sortable = columns.filter((column) => column.sortable);
  const pad = size === "sm" ? "p-4" : "p-5";

  // Same order the desktop table branches in: error, then empty, then rows. `loading` wins over both
  // below, so a slow fetch reads as busy rather than as broken.
  if (!loading && error != null) {
    return (
      <div className={pad}>
        <TableErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }
  if (!loading && table.rows.length === 0) {
    return (
      <div className={pad}>{empty ?? <TableEmptyState isFiltered={table.isFiltered} query={table.query} onClearFilters={table.clearFilters} t={t} />}</div>
    );
  }

  if (loading) {
    return (
      <ul aria-busy="true" className="divide-y divide-border-secondary">
        {Array.from({ length: loadingRows }, (_, index) => (
          <li key={index} className={cn("flex flex-col gap-3", pad)}>
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className={cn("h-4", skeletonWidth(index))} />
            <Skeleton className={cn("h-4", skeletonWidth(index + 2))} />
          </li>
        ))}
      </ul>
    );
  }

  // Resolved once, exactly as in `Table.tsx` — see {@link TableRowClick}.
  const rowClickSelects = rowClick === "select";
  const rowClickExpands = rowClick === "expand";
  const onRowClick = typeof rowClick === "function" ? rowClick : null;

  return (
    <>
      {/* The header row is gone, so sorting needs somewhere else to live. */}
      {sortable.length > 0 ? (
        <div className={cn("flex items-center gap-2 px-4 py-3", ruleEdge(dividers, "bottom"))}>
          <label className="flex items-center gap-2 text-sm text-tertiary">
            <span className="whitespace-nowrap">{t.sortBy}</span>
            <select
              value={table.sort?.key ?? ""}
              onChange={(event) => table.setSort(event.target.value ? { key: event.target.value as K, dir: table.sort?.dir ?? "asc" } : null)}
              className="h-9 rounded-lg bg-primary px-3 text-sm text-primary ring-1 ring-secondary outline-focus-ring ring-inset focus-visible:outline-2"
            >
              <option value="">{t.sortNone}</option>
              {sortable.map((column) => (
                <option key={column.key} value={column.key}>
                  {typeof column.header === "string" ? column.header : column.key}
                </option>
              ))}
            </select>
          </label>
          {table.sort ? (
            <button
              type="button"
              onClick={() => table.setSort({ key: table.sort!.key, dir: table.sort!.dir === "asc" ? "desc" : "asc" })}
              /* A ghost, so the hover wash is the translucent `bg-ghost-hover` rather than a ramp
               * stop — same reason as the row actions in `cells.tsx`: it has to step off whatever the
               * card stack is sitting on. See `--color-bg-ghost-hover` in `theme.css`. */
              className="rounded-lg px-2 py-1 text-sm text-tertiary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2"
            >
              {table.sort.dir === "asc" ? "Ascending" : "Descending"}
            </button>
          ) : null}
        </div>
      ) : null}

      <ul className="divide-y divide-border-secondary">
        {table.rows.map((row) => {
          const id = getRowId(row);
          const depth = table.rowDepth.get(id) ?? 0;
          const selected = table.selection.has(id);
          const disabled = disabledRows?.(row) ?? false;
          const resolved = expansion?.(row);
          const isBranch = expansionChildren(resolved) !== null;
          const detail = expansionDetail(resolved);
          const isOpen = table.expanded.has(id);
          const rowExpandable = Boolean(isBranch || detail);

          const clickable = !disabled && (onRowClick !== null || (rowClickSelects && selection !== "none") || (rowClickExpands && rowExpandable));
          const activateRow = () => {
            if (onRowClick) onRowClick(row);
            else if (rowClickSelects) (selection === "single" ? table.selectOnly : table.toggleRow)(id);
            else if (rowClickExpands) table.toggleExpanded(id);
          };

          return (
            <li
              key={id}
              // Tree children are nested visually by indent, exactly as in the table path.
              style={depth > 0 ? { paddingLeft: `calc(1rem + ${depth * 16}px)` } : undefined}
              className={cn("flex flex-col gap-3", pad, selected && "bg-brand-primary", disabled && "opacity-50")}
            >
              <div className="flex items-start gap-3">
                {selection !== "none" ? (
                  selection === "multiple" ? (
                    <Checkbox aria-label={t.selectRow} checked={selected} disabled={disabled} onCheckedChange={() => table.toggleRow(id)} />
                  ) : (
                    <input
                      type="radio"
                      aria-label={t.selectRow}
                      checked={selected}
                      disabled={disabled}
                      onChange={() => table.selectOnly(id)}
                      className="mt-0.5 size-4 cursor-pointer accent-bg-brand-solid"
                    />
                  )
                ) : null}

                <div
                  className={cn(
                    "min-w-0 flex-1 text-sm font-medium text-primary",
                    clickable && "cursor-pointer rounded-sm outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
                  )}
                  onClick={clickable ? activateRow : undefined}
                  // Same WCAG 2.1.1 split as the desktop row: a FUNCTION member has no other
                  // control to trigger it, so the heading becomes a real button; `select`/`expand`
                  // leave the checkbox and the chevron sitting right beside it.
                  role={clickable && onRowClick ? "button" : undefined}
                  tabIndex={clickable && onRowClick ? 0 : undefined}
                  onKeyDown={
                    clickable && onRowClick
                      ? (event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          activateRow();
                        }
                      : undefined
                  }
                >
                  {primary ? cellValue(primary, row) : null}
                </div>

                {rowExpandable ? (
                  <button
                    type="button"
                    aria-label={isOpen ? t.collapseRow : t.expandRow}
                    aria-expanded={isOpen}
                    onClick={() => table.toggleExpanded(id)}
                    className="flex size-6 shrink-0 items-center justify-center rounded-sm text-fg-quaternary outline-focus-ring hover:text-primary focus-visible:outline-2"
                  >
                    <ChevronRightIcon className={cn("size-4 transition-transform", isOpen && "rotate-90")} />
                  </button>
                ) : null}
              </div>

              <dl className="flex flex-col gap-1.5">
                {body.map((column) => (
                  <div key={column.key} className="flex items-start justify-between gap-4 text-sm">
                    <dt className="shrink-0 text-fg-quaternary">{label(column)}</dt>
                    <dd className={cn("min-w-0 text-right text-tertiary", column.align === "end" && "tabular-nums")}>{cellValue(column, row)}</dd>
                  </div>
                ))}
              </dl>

              {detail && isOpen ? <div className="rounded-lg bg-secondary p-3">{detail}</div> : null}

              {rowActions ? (
                <div className={cn("flex justify-end pt-3", ruleEdge(dividers, "top"))}>
                  <CardActions row={row} actions={rowActions} size={size} onConfirm={onConfirm} t={t} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
