import * as React from "react";

import { cn } from "../../lib/cn";
import { type PanelDividers } from "../../lib/panel";
import { ruleEdge } from "../../lib/rule";
import { Button } from "../button/Button";
import { DropdownMenu, type DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { Columns3Icon, SearchIcon } from "../icons/core";
import { Input } from "../input/Input";
import { Select } from "../select/Select";
import { Tag } from "../tag/Tag";

import { type PendingConfirm } from "./cells";

import type { BulkAction, FilterValue, TableColumn, TableToolbar } from "./columns";
import type { TableLabelReader } from "./labels";
import type { TableSize } from "./shared";
import type { UseTableResult } from "./use-table";

/**
 * The toolbar band: search, one control per filterable column, and the column-visibility menu —
 * built entirely from the COLUMN declarations, so a filter can never reference a column that
 * does not exist.
 *
 * When rows are selected it is replaced IN PLACE by the bulk-action bar: same slot, same border,
 * same height, so selecting a row does not shove the whole table down the page.
 *
 * Every reset invariant (filter change → page 1, selection cleared) already lives in `useTable`.
 * If anything here ever needs to call `setPage(1)` next to a `setFilter`, that is a bug in the
 * hook, not something to patch at this layer.
 */
export interface TableToolbarBarProps<Row, K extends string> {
  table: UseTableResult<Row, K>;
  /** The resolved label reader, threaded from `<Table>` — see `./labels`. */
  t: TableLabelReader;
  columns: readonly TableColumn<Row, K>[];
  toolbar?: TableToolbar;
  bulkActions?: readonly BulkAction[];
  size: TableSize;
  /** How the band's own bottom seam is drawn — the table's `dividers`, threaded down.
   *  Optional with a default because this bar is rendered directly by tests. */
  dividers?: PanelDividers;
  disabled?: boolean;
  /** Hands a confirm-guarded bulk action up to the table's single shared dialog. */
  onConfirm: (action: PendingConfirm) => void;
  /** The table's own outer element, so Escape-to-clear can tell whether the user is working in THIS
   *  table (see `BulkBar`). A ref rather than a `data-*` marker: it is internal wiring between two
   *  modules, and a DOM attribute would publish it. */
  rootRef?: React.RefObject<HTMLDivElement | null>;
}

/* The band's own bottom seam is `ruleEdge()` (`src/lib/rule.ts`): a transparent border box keeping the
 * 1px of layout, with the paint on a `::after` so it can carry a texture at all. The BAND const holds
 * only what the seam does not — geometry — because the seam is now a function of `dividers`. */
const BAND = "flex flex-wrap items-center gap-3 px-4 py-3 md:px-6";

/**
 * The selection announcer — a live region that is ALWAYS mounted, separate from the bulk bar.
 *
 * A live region has to exist in the DOM *before* it gets content: screen readers announce mutations
 * to a region they are already observing, not the arrival of a region that comes with its text
 * already in it. `aria-live` used to live on the bulk bar's "N selected" label, and the bulk bar
 * mounts only once `selection.size > 0` — so the FIRST selection, the one that opens the mode, was
 * never announced. Clearing back to zero unmounted the region again, so deselection was never
 * announced either, and a table with no `bulkActions` had no live region at all.
 *
 * `previouslyHad` is why clearing can be announced without announcing "no rows selected" on first
 * paint: there is nothing to report until a selection has existed.
 */
function SelectionAnnouncer({ count, t }: { count: number; t: TableLabelReader }) {
  const previouslyHad = React.useRef(false);
  if (count > 0) previouslyHad.current = true;
  const message = count > 0 ? t.selectionCount({ count }) : previouslyHad.current ? t.selectionCleared : "";
  return (
    <div aria-live="polite" role="status" className="sr-only">
      {message}
    </div>
  );
}

export function TableToolbarBar<Row, K extends string>({
  table,
  columns,
  toolbar,
  bulkActions,
  size,
  dividers = "line",
  disabled,
  onConfirm,
  rootRef,
  t,
}: TableToolbarBarProps<Row, K>) {
  const selectedCount = table.selection.size;
  const showBulk = selectedCount > 0 && bulkActions && bulkActions.length > 0;

  // Rendered on EVERY path, including the one that used to return `null`, because a live region
  // that appears together with its content is not announced (see `SelectionAnnouncer`).
  const announcer = <SelectionAnnouncer count={selectedCount} t={t} />;

  if (showBulk) {
    return (
      <>
        {announcer}
        <BulkBar table={table} actions={bulkActions} size={size} disabled={disabled} onConfirm={onConfirm} rootRef={rootRef} />
      </>
    );
  }
  if (!toolbar) return announcer;

  const search = toolbar.search;
  const filterable = columns.filter((column) => column.filter);
  const hideable = columns.filter((column) => (column.hideable ?? true) && column.header);

  return (
    <>
      {announcer}
      <div className={cn(BAND, ruleEdge(dividers, "bottom"))}>
        {search ? (
          <Input
            size={size === "sm" ? "sm" : "md"}
            type="text"
            leading={<SearchIcon />}
            placeholder={(typeof search === "object" && search.placeholder) || t.search}
            aria-label={(typeof search === "object" && search.label) || t.search}
            value={table.query}
            disabled={disabled}
            onChange={(event) => table.setQuery(event.target.value)}
            className="w-full sm:w-64"
          />
        ) : null}

        {filterable.map((column) => (
          <ColumnFilterControl key={column.key} column={column} table={table} size={size} disabled={disabled} t={t} />
        ))}

        <div className="ml-auto flex items-center gap-2">
          {toolbar.columnVisibility && hideable.length > 0 ? (
            <DropdownMenu
              trigger={
                <Button variant="secondary" size={size === "sm" ? "sm" : "md"} leading={<Columns3Icon />} disabled={disabled}>
                  {t.columns}
                </Button>
              }
              items={hideable.map((column): DropdownMenuItem => ({
                type: "checkbox",
                label: typeof column.header === "string" ? column.header : column.key,
                checked: table.columnVisibility[column.key] !== false,
                onCheckedChange: () => table.toggleColumn(column.key),
              }))}
              align="end"
            />
          ) : null}
          {toolbar.actions}
        </div>
      </div>

      {/* The chip band. Returns null when nothing is active so it vanishes rather than sitting
          empty — an always-present strip reads as chrome the user cannot dismiss. */}
      {table.activeFilters.length > 0 ? (
        <div className={cn(BAND, "gap-2 py-2", ruleEdge(dividers, "bottom"))}>
          {table.activeFilters.map((filter) => (
            <Tag key={filter.key} size="sm" onRemove={filter.clear} removeLabel={t.removeFilter({ label: filter.label })}>
              {filter.label}: {filter.display}
            </Tag>
          ))}
          <Button variant="link" size="sm" onClick={table.clearFilters}>
            Clear all
          </Button>
        </div>
      ) : null}
    </>
  );
}

function ColumnFilterControl<Row, K extends string>({
  column,
  table,
  size,
  disabled,
  t,
}: {
  column: TableColumn<Row, K>;
  table: UseTableResult<Row, K>;
  t: TableLabelReader;
  size: TableSize;
  disabled?: boolean;
}) {
  const filter = column.filter!;
  const label = ("label" in filter && filter.label) || (typeof column.header === "string" ? column.header : column.key);
  // Annotated, not inferred: `table.filters` is a generic-keyed `Partial<Record<K, …>>`, so the
  // inferred type is a DEFERRED indexed access that control-flow analysis will not narrow — every
  // `current.kind === "number"` check below would silently do nothing.
  const current: FilterValue | undefined = table.filters[column.key];
  const controlSize = size === "sm" ? "sm" : "md";

  if (filter.kind === "facet") {
    // Counts come from the live rows and reflect the OTHER active filters, so they answer "what
    // would this give me?" rather than restating what is already on screen.
    const counts = table.facetCounts(column.key);
    const options =
      filter.options ??
      // Sorted so the list is scannable. `toSorted` would be tidier but needs ES2023 and this
      // project targets ES2021 (tsconfig) — the spread already copies, so `sort` mutates nothing.
      // eslint-disable-next-line unicorn/no-array-sort, unicorn/prefer-iterator-to-array
      [...counts.keys()].sort((a, b) => a.localeCompare(b)).map((value) => ({ value, label: value as React.ReactNode }));
    const selected = current?.kind === "facet" ? current.values : [];

    return (
      <Select
        multiple
        size={controlSize}
        disabled={disabled}
        aria-label={label}
        placeholder={label}
        // One sideways-scrolling pill line at bar height: uncapped, a third selected value wraps the
        // row and the whole band gets taller as you filter. The chip band below names the full
        // selection anyway, so the trigger only owes you what fits.
        maxRows={1}
        value={selected as string[]}
        onValueChange={(values) => table.setFilter(column.key, { kind: "facet", values: values as string[] })}
        // Above 8 options a flat list stops being scannable, so search turns itself on.
        options={options.map((option) => ({
          value: option.value,
          label: option.label ?? option.value,
          trailing: counts.has(option.value) ? <span className="text-xs text-fg-quaternary tabular-nums">{counts.get(option.value)}</span> : undefined,
        }))}
        // The same 160px as the text filter below, so a band of mixed filters reads as one row of
        // boxes. (`min-w-40` was here and did nothing: the trigger used to hug, so a floor on the
        // column left the box at ~90–103px inside a 160px slot.)
        className="w-40"
      />
    );
  }

  if (filter.kind === "text") {
    return (
      <Input
        size={controlSize}
        type="text"
        aria-label={label}
        placeholder={label}
        disabled={disabled}
        value={current?.kind === "text" ? current.value : ""}
        onChange={(event) => table.setFilter(column.key, { kind: "text", value: event.target.value })}
        className="w-40"
      />
    );
  }

  if (filter.kind === "number") {
    // Narrow explicitly: `current` is the whole FilterValue union, and a stale value of another
    // kind (a facet left over from a changed column) must read as empty rather than crash.
    const value = current && current.kind === "number" ? current : undefined;
    const min = value?.min;
    const max = value?.max;
    return (
      <span className="flex items-center gap-1.5">
        <Input
          size={controlSize}
          type="text"
          inputMode="numeric"
          aria-label={t.filterMin({ label })}
          placeholder={t.filterMinPlaceholder}
          disabled={disabled}
          value={min ?? ""}
          onChange={(event) => table.setFilter(column.key, { kind: "number", min: event.target.value === "" ? undefined : Number(event.target.value), max })}
          className="w-20"
        />
        <span className="text-sm text-fg-quaternary">–</span>
        <Input
          size={controlSize}
          type="text"
          inputMode="numeric"
          aria-label={t.filterMax({ label })}
          placeholder={t.filterMaxPlaceholder}
          disabled={disabled}
          value={max ?? ""}
          onChange={(event) => table.setFilter(column.key, { kind: "number", min, max: event.target.value === "" ? undefined : Number(event.target.value) })}
          className="w-20"
        />
      </span>
    );
  }

  const range = current && current.kind === "dateRange" ? current : undefined;
  const from = range?.from;
  const to = range?.to;
  return (
    <span className="flex items-center gap-1.5">
      <input
        type="date"
        aria-label={t.filterFrom({ label })}
        disabled={disabled}
        value={from ?? ""}
        onChange={(event) => table.setFilter(column.key, { kind: "dateRange", from: event.target.value || undefined, to })}
        className="h-10 rounded-lg bg-primary px-3 text-sm text-primary ring-1 ring-secondary outline-focus-ring ring-inset focus-visible:outline-2"
      />
      <span className="text-sm text-fg-quaternary">–</span>
      <input
        type="date"
        aria-label={t.filterTo({ label })}
        disabled={disabled}
        value={to ?? ""}
        onChange={(event) => table.setFilter(column.key, { kind: "dateRange", from, to: event.target.value || undefined })}
        className="h-10 rounded-lg bg-primary px-3 text-sm text-primary ring-1 ring-secondary outline-focus-ring ring-inset focus-visible:outline-2"
      />
    </span>
  );
}

function BulkBar<Row, K extends string>({
  table,
  actions,
  size,
  disabled,
  onConfirm,
  rootRef,
}: {
  table: UseTableResult<Row, K>;
  actions: readonly BulkAction[];
  size: TableSize;
  rootRef?: React.RefObject<HTMLDivElement | null>;
  // `disabled` never used to reach here, so every bulk action and "Select all" stayed live while
  // the table was loading — the one band that replaces the toolbar was the one that ignored it.
  disabled?: boolean;
  onConfirm: (action: PendingConfirm) => void;
}) {
  const count = table.selection.size;
  // How much of that selection is actually on screen — from the engine, which derives it from the
  // same page id set `togglePage` writes. Recomputing it here from `rows` would be a second channel
  // that can disagree (disabled rows, expanded children) about the number the header checkbox and
  // this bar must both read the same way.
  const onPage = table.selectionOnPage;

  // Escape clears the selection — the bar is a mode, and every mode needs a way out that does not
  // require finding a button. But it is THIS TABLE's mode, and the listener is on the document, so
  // it used to fire for an Escape pressed anywhere on the page: dismissing an unrelated dialog,
  // closing a native autofill dropdown, or backing out of a search field silently discarded a
  // 50-row selection. Escape is the most contended key on a page; owning it globally is a bug.
  //
  // So it clears only when nothing else could reasonably own the keypress:
  //   - focus is inside this table, or
  //   - focus is nowhere (`<body>`), which is where it lands after "Select all N" replaces the
  //     button that had it — the convenience case, with no competing owner to steal from.
  // Focus in ANY other element — including a portalled popup, which is outside the table's DOM —
  // means that element owns Escape and this stays out of the way.
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const root = rootRef?.current;
      const active = root?.ownerDocument.activeElement ?? null;
      const focusIsIdle = active === null || active === root?.ownerDocument.body;
      // No `rootRef` (a caller rendering the bar directly) keeps the old unscoped behaviour rather
      // than silently doing nothing.
      if (root && !focusIsIdle && !root.contains(active)) return;
      table.clearSelection();
    };
    globalThis.addEventListener("keydown", onKeyDown);
    return () => globalThis.removeEventListener("keydown", onKeyDown);
  }, [table, rootRef]);

  return (
    <div className={cn(BAND, "bg-brand-primary")}>
      {/* Visible text only — announcing is `SelectionAnnouncer`'s job, and `aria-live` here would
          both double-announce and, being mounted with its content, fail to announce at all.

          The count splits because a selection SURVIVES a page turn and a sort (use-table.ts, the
          invariant header), so the ids it holds are routinely not all on screen. Unsplit, "12
          selected" over a page showing 3 ticked rows reads as a bug in the table rather than as the
          9 rows waiting on page 2 — and it is those 12 that a bulk action receives. */}
      <span className="text-sm font-medium text-primary">
        {count} selected{onPage < count ? <span className="font-normal text-tertiary"> · {onPage} on this page</span> : null}
      </span>

      {/* Only offered when the page selection is a strict subset — "select all 240" on a table of
          240 already-selected rows is noise. Never under `manual`: the engine holds the page the
          server sent and cannot name the other 230, so the link would promise a selection it has no
          ids to make. */}
      {!table.manual && table.selectionState === "page" && table.totalRows > count ? (
        <Button variant="link" size="sm" onClick={table.selectAll}>
          Select all {table.totalRows}
        </Button>
      ) : null}

      <div className="ml-auto flex items-center gap-2">
        {actions.map((action, index) => (
          // Index-keyed: `label` is caller-supplied free text, so two actions sharing one label
          // collided and React reused the wrong button's state.
          <Button
            key={`${action.label}-${index}`}
            variant="secondary"
            color={action.color ?? "neutral"}
            size={size === "sm" ? "sm" : "md"}
            leading={action.icon}
            disabled={disabled}
            onClick={() => {
              // Snapshot the selection NOW: the dialog is async, and `table.selection` will have
              // moved on if the user keeps clicking behind it.
              const ids = table.selection;
              const fire = () => action.onClick(ids);
              if (action.confirm) onConfirm({ label: action.label, color: action.color, confirm: action.confirm, run: fire });
              else fire();
            }}
          >
            {action.label}
          </Button>
        ))}
        <Button variant="link" size="sm" disabled={disabled} onClick={table.clearSelection}>
          Clear
        </Button>
      </div>
    </div>
  );
}
