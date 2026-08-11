import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnPositiveInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { overflowClasses, type OverflowMode } from "../../lib/overflow";
import { type PanelDividers } from "../../lib/panel";
import { ruleEdge } from "../../lib/rule";
import { ScrollView } from "../../lib/scroll-area";
import { skeletonWidth } from "../../lib/skeleton";
import { Badge } from "../badge/Badge";
import { Checkbox } from "../checkbox/Checkbox";
import { ArrowDownIcon, ChevronRightIcon, ChevronsUpDownIcon, CircleAlertIcon } from "../icons/core";
import { Pagination, type PaginationAlign, type PaginationColor, type PaginationVariant } from "../pagination/Pagination";
import { Skeleton } from "../skeleton/Skeleton";
import { Tooltip } from "../tooltip/Tooltip";

import { TableCardStack } from "./cards";
import { ConfirmAction, RowActionsCell, TableEmptyState, TableErrorState, cellContent, type PendingConfirm } from "./cells";
import {
  expansionChildren,
  expansionDetail,
  flattenColumns,
  hasColumnGroups,
  isColumnGroup,
  type BulkAction,
  type RowActions,
  type TableColumn,
  type TableRowClick,
  type TableToolbar,
} from "./columns";
import { TABLE_LABELS, type TableLabels } from "./labels";
import { useRowKeyboard } from "./row-keyboard";
import {
  ALIGN,
  ALIGN_FLEX,
  CELL_FOCUS,
  CELL_TEXT,
  HEAD_DIVIDER,
  HEAD_DIVIDER_CELL,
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
  ROW_HOVER_STRIPED,
  ROW_STRIPE,
  SCROLLER_VIEWPORT,
  SHELL,
  SIZE,
  SORT_ICON,
  type TableRowHover,
  type TableSize,
  type TableTreatment,
} from "./shared";
import { TableToolbarBar } from "./toolbar";

import type { UseTableResult } from "./use-table";

/** How a table collapses when it is wider than its container. ONE union, not a `mobileCards`
 *  boolean: `scroll` is a real named member and the default, and a third strategy can join
 *  without turning into a boolean pair. */
export type TableResponsive = "scroll" | "cards";

/**
 * The footer's look, for `<Table pagination={{ … }}>`.
 *
 * `align`, `color`, `goto` and `siblingCount` are `<Pagination>` props the table could not reach at
 * all — the only way to a page field or a `siblingCount={0}` window was to stop using `<Table>` and
 * hand-render the footer.
 *
 * VIEW ONLY, deliberately. Everything `useTable()` owns is absent — `page`, `pageSize`, `paginate`,
 * `rowCount`, the `default*` seeds, the `on*Change` callbacks — because a state prop here would be a
 * second owner (docs/api-policy.md § one state owner) that no gate can catch: `state:check` compares
 * TOP-LEVEL prop names and cannot see inside an object. `Table.test-d.tsx` is what holds that line.
 * `pageSizeOptions` is absent for a different reason: it stays a top-level `<Table>` prop, so the
 * select's contents keep ONE home rather than two that can disagree.
 */
export interface TablePaginationOptions {
  variant?: PaginationVariant;
  align?: PaginationAlign;
  color?: PaginationColor;
  goto?: boolean;
  siblingCount?: number;
}

export interface TableProps<Row, K extends string = string> {
  /**
   * The engine. Build it with `useTable({ rows, columns, getRowId, … })`.
   *
   * There is no self-managed mode: a table has exactly ONE state owner, the same rule
   * `const [form, Form] = useForm()` holds in `src/form/`. `<Table>` renders what the instance
   * says — it never builds a second one, and it takes no `rows`/`columns`/`getRowId` of its own to
   * disagree with (see `docs/api-policy.md` § one state owner).
   */
  table: UseTableResult<Row, K>;

  /** `sm` (36px header / 56px rows) · `md` (44 / 72). @default "md" */
  size?: TableSize;
  /**
   * How the BODY ROWS are separated — hairline rules, or alternating fills. @default "divided"
   *
   * Distinct from {@link TableProps.dividers}, and the split is deliberate: this answers "rules or
   * stripes for the data?", which is a question about the rows and has an either/or answer that a
   * texture cannot express. `dividers` answers "how is the CHROME seamed?".
   */
  treatment?: TableTreatment;
  /**
   * How the CHROME band seams are drawn — under the toolbar, under the header band, above the
   * pagination footer, and around the card stack's own bands. The library-wide texture vocabulary
   * (`src/lib/rule.ts`), with `"none"` naming the off state.
   *
   * NOT the body rows: those are {@link TableProps.treatment}, because "rules vs stripes" is a
   * different question from "which ink". A table showing 200 dotted row rules is noise; a dotted
   * seam under its toolbar is a legitimate quiet-chrome choice.
   * @default "line"
   */
  dividers?: PanelDividers;
  /**
   * Whether a row washes under the pointer. `"none"` turns the wash off for a table that is pure
   * output — nothing on the row responds to a click, so feedback that says "this is interactive"
   * is a lie. Orthogonal to `treatment` (the resting fill) and to `selection` (a selected row
   * keeps its brand wash either way). The card stack (`responsive="cards"`) paints no row wash at
   * all, so this only describes the table path.
   *
   * @default "highlight"
   */
  rowHover?: TableRowHover;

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
  rowActions?: RowActions<Row>;

  /**
   * What a click on the row body does — `"none"` (default) · `"select"` · `"expand"` · your own
   * `(row) => void`. See {@link TableRowClick}; controls inside cells stop propagation, so the
   * checkbox, the chevron and the row-action menu keep working under every member.
   *
   * `"select"` needs `selection` on the `useTable()` instance and `"expand"` needs `expansion` —
   * both dev-warn (and stay inert) otherwise.
   *
   * @default "none"
   */
  rowClick?: TableRowClick<Row>;

  toolbar?: TableToolbar;
  bulkActions?: readonly BulkAction[];

  /**
   * Renders a `<Pagination>` footer. `true` takes its defaults, a string picks the variant, an object
   * configures it — the same widening `toolbar.search` already ships.
   *
   * @default false
   */
  pagination?: boolean | PaginationVariant | TablePaginationOptions;
  /** Rows-per-page choices for that footer. `<Pagination>` has always accepted this, but the
   *  table never forwarded it — so the ONLY way to reach it was to stop using `<Table>`, and a
   *  `defaultPageSize` outside the default list rendered a select with no matching option:
   *  "Rows per page: 10" while paginating in 8s. It is the SELECT's contents, not a bound on the
   *  state — `table.setPageSize(n)` still takes any `n` — so it stays on the view beside
   *  `pagination`. */
  pageSizeOptions?: readonly number[];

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

  /** Override the table family's own copy — the selection and expansion controls, the empty and
   *  error states, the toolbar's search + filter names, its selection live region, and card mode's
   *  sort row. ONE scope for `Table` + its toolbar, cells and cards. Merges under
   *  `<JenosizeUIProvider labels={{ table }}>`; see `docs/i18n-policy.md`. */
  labels?: TableLabels;

  /** Layout/spacing only. Never restyles internals. */
  className?: string;
}

/* ────────────────────────────────────────────────────────────── cell plumbing */

/**
 * The one place the `width` union is resolved. A NUMBER is the only member that can land in
 * `style.width` or feed a sticky offset; `"grow"` is `width:100%` applied as a class (so the
 * inline style must stay absent — it would win and silently cancel the growth), and `"fit"` (the
 * default) declares nothing at all.
 */
function widthPx<Row, K extends string>(column: TableColumn<Row, K>): number | undefined {
  return typeof column.width === "number" ? column.width : undefined;
}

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
    offset += widthPx(column) ?? 0;
  }

  offset = 0;
  for (let i = columns.length - 1; i >= 0; i -= 1) {
    const column = columns[i]!;
    if (column.pin !== "end") break;
    end.set(column.key, offset);
    offset += widthPx(column) ?? 0;
  }

  return { start, end };
}

/**
 * Tree geometry. The disclosure sits INSIDE the first cell, not in a leading gutter column.
 *
 * A gutter column cannot indent. Table columns are rigid, so padding one cell widens the column for
 * every row: the twisty would keep a fixed x while only the label stepped right, and a nested
 * branch's chevron would sit at exactly the same x as a root's — reading as though it belonged to
 * the level above. Putting it in the tree column makes chevron + label ONE unit that the cell's
 * `padding-left` shifts together, which is the only arrangement a `<table>` allows.
 *
 * A `detail` panel is the other case and keeps its gutter: it belongs to the ROW, not to a node in
 * a hierarchy, so there is no depth for it to track.
 */
const TREE_LEAD = 28; // a size-6 twisty + gap-1
const TREE_INDENT = 20; // one depth step

/* ─────────────────────────────────────────────────────────────────── the table */

/**
 * A data table: `columns` describe the shape, `rows` are your own objects — and both live on the
 * `useTable()` instance you hand it.
 *
 * A pure VIEW. It owns no state and builds no engine, so there is exactly one place a table's data
 * and behaviour are configured, and one place the invariants live (page resets on filter, clamps
 * when the set shrinks, selection clears when the scope changes). Client-side sorting, filtering,
 * selection and pagination still work with no wiring beyond the hook call; a server-side backend
 * passes `manual` to `useTable` and receives the intent instead.
 */
export function Table<Row, K extends string = string>(props: TableProps<Row, K>) {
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
    className,
  } = props;

  // Resolved ONCE here and threaded into `cells` / `toolbar` / `cards` as a prop, the same way the
  // columns travel — this family has no context of its own to hang it on.
  const t = useLabels("table", TABLE_LABELS, labels);

  /* Everything about the DATA comes off the instance, never off a second channel — so the view can
   * never render a different column set, or a different row identity, from the one the engine
   * sorts, filters and selects by. */
  const { columns, getRowId, expansion, disabledRows, isTree, selectionMode: selection } = table;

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

  /* The row-click union, resolved ONCE. Every consumer below — the cursor, the tab stop, the key
   * handler, the click, the selection cell's propagation guard and the dev-warns — reads these,
   * so the affordance, the keyboard path and the action can never describe different members. */
  const rowClickSelects = rowClick === "select";
  const rowClickExpands = rowClick === "expand";
  const onRowClick = typeof rowClick === "function" ? rowClick : null;

  /** `isTree` (see {@link TREE_LEAD}) is the engine's — it reads the SOURCE rows, so a filter that
   *  happens to hide every branch can't move the twisty into a different column mid-session. */
  /** Only a detail-panel table injects the leading chevron column; a tree carries it in-cell. */
  const gutterExpander = expandable && !isTree;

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
  const columnSpan = visibleColumns.length + (hasSelection ? 1 : 0) + (gutterExpander ? 1 : 0) + (rowActions ? 1 : 0);
  const gutterWidth = (hasSelection ? (size === "sm" ? 36 : 44) : 0) + (gutterExpander ? 40 : 0);
  const offsets = React.useMemo(() => pinOffsets(visibleColumns, gutterWidth), [visibleColumns, gutterWidth]);

  /* A pinned edge shadow only means anything while the scroller is actually clipping. A
   * ResizeObserver flags the scroller; pinned cells read it through a group selector — so a
   * narrow table shows no shadow at all rather than a permanent fake edge.
   *
   * `group/scroller` and the `data-overflowing` this writes must be the SAME element, and it must
   * be the one that SCROLLS — which is now the `ScrollView` viewport, not its Root. `relative` for
   * the same reason: a pinned cell's `::before` edge shadow is positioned against it. */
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

  /* Row-level keyboard navigation — arrows, Space, Shift+arrow, Home/End. Wired whenever a row is
   * SELECTABLE or carries a click action, because those are the two cases where a row is a control
   * and not just a line of text. `rowIds` is the render order, so it follows the sort and the page. */
  const rowIds = React.useMemo(() => table.rows.map(getRowId), [table.rows, getRowId]);
  const rowNav = useRowKeyboard({
    rowIds,
    isDisabled: React.useCallback(
      (id: string) => {
        if (!disabledRows) return false;
        const row = table.rows.find((r) => getRowId(r) === id);
        return row ? disabledRows(row) : false;
      },
      [disabledRows, table.rows, getRowId]
    ),
    onToggle: hasSelection ? (selection === "single" ? table.selectOnly : table.toggleRow) : undefined,
    onExtend: selection === "multiple" ? table.selectRange : undefined,
    enabled: hasSelection || onRowClick !== null,
  });

  /**
   * Never hide rows without a control to reach them.
   *
   * Slicing belongs to the engine (`useTable`'s `paginate`, on by default) and the footer belongs to
   * the view, so this is the one place the two have to agree: whatever `pagination` says, a table
   * that is CURRENTLY hiding rows shows its pager. Without it a `useTable()` left on its defaults
   * rendered rows 1-10 of 500 with no footer and no warning — 490 rows silently unreachable. A table
   * that fits on one page slices nothing, so it stays footer-free. An explicit `pagination={false}`
   * still wins, so opting out stays possible.
   */
  // Read the RAW prop, not the defaulted local: `pagination = false` in the destructure above makes
  // "omitted" and "explicitly false" indistinguishable, and only the latter should suppress a pager
  // over hidden rows.
  const slicesRows = table.totalRows > table.rows.length;
  const showPagination = props.pagination === false ? false : Boolean(pagination) || slicesRows;

  /* The three truthy shapes collapse to one object here, so the render below reads a single shape:
   * `true` means defaults, a string is shorthand for `{ variant }`, an object is itself. */
  const paginationOptions: TablePaginationOptions = typeof pagination === "string" ? { variant: pagination } : typeof pagination === "object" ? pagination : {};

  /* Pinning constraints the type cannot express. A pinned column with no width gets a wrong sticky
   * offset, and a BAND that straddles the pin boundary renders incoherently: its leaf freezes while
   * the band header above it scrolls away, so the two disagree about which column they describe. */
  React.useEffect(() => {
    // `loadingRows` feeds `Array.from({ length })`: 0 renders a header over an empty tbody while
    // `showEmpty` is suppressed by `loading`, so the table reads as broken rather than as busy.
    warnPositiveInt("Table", "loadingRows", loadingRows);
    // A row-click member that drives ENGINE state is inert without the engine feature behind it,
    // and silently so — the rows just stop responding. The type cannot catch it: `selection` and
    // `expansion` live on the `useTable()` instance, one prop away.
    if (rowClickSelects && !hasSelection) {
      devWarn('<Table rowClick="select"> has nothing to select — pass `selection: "single" | "multiple"` to useTable().');
    }
    if (rowClickExpands && !expandable) {
      devWarn('<Table rowClick="expand"> has nothing to expand — pass `expansion` to useTable().');
    }
    for (const column of visibleColumns) {
      // `"grow"`/`"fit"` are as unusable as an omitted width here: an offset needs a NUMBER.
      if (column.pin && widthPx(column) === undefined) {
        devWarn(`<Table> column "${column.key}" is pinned but has no numeric \`width\` — sticky offsets cannot be computed from an auto width.`);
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
  }, [columns, visibleColumns, table.columnVisibility, loadingRows, rowClickSelects, rowClickExpands, hasSelection, expandable]);

  /**
   * Does the injected gutter (selection / expander) freeze with the pinned run?
   *
   * It has to whenever anything pins to the start: {@link pinOffsets} already measures every
   * start offset FROM the gutter's width, so a scrolling gutter would slide out from under the
   * frozen column that is offset by it. Nothing pinned ⇒ nothing freezes, so toggling `pin` off
   * leaves the whole table scrolling as one.
   */
  const pinGutter = visibleColumns[0]?.pin === "start";
  const expanderWidth = gutterExpander ? 40 : 0;

  /** One leaf header cell — shared by the banded and unbanded header rows so a sort button, a
   *  tooltip and a pin behave identically wherever the column happens to sit. */
  const renderHeadCell = (column: TableColumn<Row, K>, rowSpan?: number) => {
    const sorted = table.sort?.key === column.key ? table.sort.dir : null;
    const align = column.align ?? "start";
    const pin = column.pin;
    // The tree column's cells reserve a twisty slot, so its header clears the same slot — otherwise
    // the heading would hang under the chevrons instead of over the labels it names.
    const leadsTree = isTree && column.key === visibleColumns[0]?.key;
    return (
      <th
        key={column.key}
        scope="col"
        rowSpan={rowSpan}
        style={{
          width: widthPx(column),
          ...(pin === "start" && { left: offsets.start.get(column.key) }),
          ...(pin === "end" && { right: offsets.end.get(column.key) }),
          ...(leadsTree && { paddingLeft: `calc(${geometry.pxValue} + ${TREE_LEAD}px)` }),
        }}
        aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : column.sortable ? "none" : undefined}
        className={cn(
          "relative bg-secondary",
          geometry.px,
          geometry.headPy,
          ALIGN[align],
          column.width === "grow" && "w-full",
          // A cell that spans both banded rows sits in the first one, out of reach of the leaf
          // row's HEAD_DIVIDER — it draws the header's bottom rule itself.
          rowSpan ? HEAD_DIVIDER_CELL : null,
          pin && cn(PIN_BASE, pin === "start" ? PIN_SHADOW_START : PIN_SHADOW_END)
        )}
      >
        <span className={cn("flex items-center gap-1", ALIGN_FLEX[align])}>
          {column.sortable ? (
            <button
              type="button"
              onClick={() => table.toggleSort(column.key)}
              className={cn(
                "flex cursor-pointer items-center gap-1 rounded-sm outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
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
                aria-label={t.columnInfo({ header: typeof column.header === "string" ? column.header : column.key })}
                className="cursor-pointer text-fg-quaternary hover:text-tertiary"
              >
                <CircleAlertIcon className="size-4" />
              </button>
            </Tooltip>
          ) : null}
        </span>
      </th>
    );
  };

  /**
   * The injected leading columns. `rowSpan` is passed under a banded header: they have no band
   * above them, so they occupy BOTH header rows from the first one — without it the leaf row
   * started one cell early and every leaf header sat under the wrong column (the selection gutter
   * was labelled "Email").
   */
  const renderGutters = (rowSpan?: number) => (
    <>
      {gutterExpander ? (
        <th
          scope="col"
          rowSpan={rowSpan}
          style={pinGutter ? { left: 0 } : undefined}
          className={cn("relative w-10 bg-secondary", geometry.gutterPx, rowSpan ? HEAD_DIVIDER_CELL : null, pinGutter && PIN_BASE)}
        >
          <span className="sr-only">{t.expandColumn}</span>
        </th>
      ) : null}
      {hasSelection ? (
        <th
          scope="col"
          rowSpan={rowSpan}
          style={pinGutter ? { left: expanderWidth } : undefined}
          className={cn("relative bg-secondary", geometry.selectionWidth, geometry.gutterPx, rowSpan ? HEAD_DIVIDER_CELL : null, pinGutter && PIN_BASE)}
        >
          {selection === "multiple" ? (
            <Checkbox
              aria-label={t.selectAll}
              checked={table.selectionState === "page" || table.selectionState === "all"}
              // THIS page, which is what the label promises and what the click does. Read off the
              // global `"some"` instead, the box sat indeterminate on a page with nothing ticked —
              // reachable the moment a selection started surviving a page turn, because "some rows
              // somewhere are selected" is not "some rows here are".
              indeterminate={table.selectionOnPage > 0 && table.selectionState !== "page" && table.selectionState !== "all"}
              onCheckedChange={() => table.togglePage()}
            />
          ) : (
            // `single` has nothing to select-all. UUI renders a checkbox here anyway (its row cell
            // never checks selectionMode) — that is a bug; the honest header for a radio column is
            // an empty one.
            <span className="sr-only">{t.selectColumn}</span>
          )}
        </th>
      ) : null}
    </>
  );

  const body = (
    <table className="w-full border-separate border-spacing-0" aria-busy={loading || undefined}>
      {caption ? <caption className="sr-only">{caption}</caption> : null}

      <thead className={cn("bg-secondary", stickyHeader && "sticky top-0 z-3")}>
        {banded ? (
          <tr className={geometry.head}>
            {renderGutters(2)}
            {columns.map((entry, index) => {
              if (isColumnGroup(entry)) {
                const shown = entry.columns.filter((c) => table.columnVisibility[c.key] !== false);
                // Hiding every leaf of a band hides the band with them.
                if (shown.length === 0) return null;
                // A band whose leaves ALL pin freezes with them — otherwise the label scrolls away
                // from the columns it names, which is the same incoherence the dev-warn above
                // rejects for a band that only partly pins. Its offset is the edge-most leaf's.
                const bandPin = shown.every((c) => c.pin === "start") ? "start" : shown.every((c) => c.pin === "end") ? "end" : undefined;
                const bandOffset = bandPin === "start" ? offsets.start.get(shown[0]!.key) : bandPin === "end" ? offsets.end.get(shown.at(-1)!.key) : undefined;
                return (
                  <th
                    key={`band-${index}`}
                    scope="colgroup"
                    colSpan={shown.length}
                    style={bandPin === "start" ? { left: bandOffset } : bandPin === "end" ? { right: bandOffset } : undefined}
                    className={cn(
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
                    )}
                  >
                    {entry.header}
                  </th>
                );
              }
              // A standalone column has no band above it, so its header spans both rows.
              return table.columnVisibility[entry.key] === false ? null : renderHeadCell(entry, 2);
            })}
            {rowActions ? <th aria-hidden="true" rowSpan={2} className={cn("relative bg-secondary", HEAD_DIVIDER_CELL)} /> : null}
          </tr>
        ) : null}

        <tr className={cn(geometry.head, HEAD_DIVIDER)}>
          {banded ? null : renderGutters()}
          {banded
            ? columns.flatMap((entry) =>
                isColumnGroup(entry) ? entry.columns.filter((c) => table.columnVisibility[c.key] !== false).map((c) => renderHeadCell(c)) : []
              )
            : visibleColumns.map((column) => renderHeadCell(column))}
          {banded || !rowActions ? null : (
            <th scope="col" className={cn("relative bg-secondary", geometry.actionsPx)}>
              <span className="sr-only">{t.actionsColumn}</span>
            </th>
          )}
        </tr>
      </thead>

      <tbody>
        {loading ? (
          Array.from({ length: loadingRows }, (_, index) => (
            <tr key={`skeleton-${index}`} className={cn(ROW_BASE, geometry.row, ROW_DIVIDER)}>
              {gutterExpander ? (
                <td style={pinGutter ? { left: 0 } : undefined} className={cn("relative", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit"))} />
              ) : null}
              {hasSelection ? (
                <td
                  style={pinGutter ? { left: expanderWidth } : undefined}
                  className={cn("relative", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit"))}
                >
                  <Skeleton className="size-4" />
                </td>
              ) : null}
              {visibleColumns.map((column, columnIndex) => (
                <td
                  key={column.key}
                  // The tree column's twisty slot is reserved while loading too, so the bars line up
                  // with the header and don't jump left as the rows arrive.
                  style={isTree && columnIndex === 0 ? { paddingLeft: `calc(${geometry.pxValue} + ${TREE_LEAD}px)` } : undefined}
                  className={cn("relative", geometry.px, geometry.cellPy)}
                >
                  <Skeleton className={cn("h-4", skeletonWidth(index + columnIndex))} />
                </td>
              ))}
              {rowActions ? (
                <td className={cn("relative", geometry.actionsPx)}>
                  <Skeleton className="ml-auto h-4 w-12" />
                </td>
              ) : null}
            </tr>
          ))
        ) : error ? (
          <tr>
            <td colSpan={columnSpan}>
              <TableErrorState error={error} onRetry={onRetry} t={t} />
            </td>
          </tr>
        ) : showEmpty ? (
          <tr>
            <td colSpan={columnSpan}>
              {empty ?? <TableEmptyState isFiltered={table.isFiltered} query={table.query} onClearFilters={table.clearFilters} t={t} />}
            </td>
          </tr>
        ) : (
          table.rows.map((row, rowIndex) => {
            const id = getRowId(row);
            const depth = table.rowDepth.get(id) ?? 0;
            const selected = table.selection.has(id);
            const disabled = disabledRows?.(row) ?? false;
            /* Zebra parity from the DATA index. `odd:` counted `<tbody>`'s element children, and an
             * expanded detail row is one — so opening a panel flipped the stripe for every row below
             * it, and the panel itself took the next value instead of its parent's. 1-based `odd:`
             * striped the first row, so index 0 is striped here. */
            const striped = rowIndex % 2 === 0;
            const resolved = expansion?.(row);
            const isBranch = expansionChildren(resolved) !== null;
            const detail = expansionDetail(resolved);
            const isOpen = table.expanded.has(id);
            const rowExpandable = Boolean(isBranch || detail);

            /* One predicate for the cursor, the tab stop, the key handler and the click, so the
             * affordance and the ability to use it can never disagree. A member that drives engine
             * state is only clickable where there is state to drive: `expand` on a LEAF has no
             * chevron, so the row must not offer a pointer cursor either. */
            const rowClickable = !disabled && (onRowClick !== null || (rowClickSelects && hasSelection) || (rowClickExpands && rowExpandable));

            /** The one place a row click resolves to an action. `select` calls exactly what the
             *  row's own control calls — `selectOnly` for a radio, `toggleRow` for a checkbox — so
             *  the two triggers can never drift into doing different things. */
            const activateRow = () => {
              if (onRowClick) onRowClick(row);
              else if (rowClickSelects) (selection === "single" ? table.selectOnly : table.toggleRow)(id);
              else if (rowClickExpands) table.toggleExpanded(id);
            };

            const twisty = rowExpandable ? (
              <button
                type="button"
                aria-label={isOpen ? t.collapseRow : t.expandRow}
                onClick={(event) => {
                  event.stopPropagation();
                  table.toggleExpanded(id);
                }}
                className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-fg-quaternary outline-focus-ring hover:text-primary focus-visible:outline-2"
              >
                <ChevronRightIcon className={cn("size-4 transition-transform", isOpen && "rotate-90")} />
              </button>
            ) : null;

            return (
              <React.Fragment key={id}>
                <tr
                  data-selected={selected || undefined}
                  aria-selected={hasSelection ? selected : undefined}
                  aria-expanded={rowExpandable ? isOpen : undefined}
                  aria-level={hasRenderedChildRow ? depth + 1 : undefined}
                  data-row-id={id}
                  onFocus={() => rowNav.onRowFocus(id)}
                  onClick={(event) => {
                    // Shift+click extends the selection instead of running the row's own action —
                    // doing both would sweep a range AND open a record in one press.
                    if (rowNav.onRowPointerDown(id, event.shiftKey)) return;
                    if (rowClickable) activateRow();
                  }}
                  // WCAG 2.1.1: `onClick` on a `<tr>` with no `tabIndex` and no key handler is
                  // MOUSE-ONLY, and `cursor-pointer` advertised it to mouse users alone. There was no
                  // other way to trigger the action — a row-click table is usually "open this
                  // record", so the primary action of the whole table was unreachable by keyboard.
                  //
                  // Only for the FUNCTION member. `select`/`expand` leave their control on the row —
                  // the checkbox and the chevron are already reachable, already announce their state,
                  // and already answer Space/Enter — so focusing the row too would add a second tab
                  // stop per row that does the same thing, on a 50-row page.
                  /* ONE roving tab stop for the whole body — `0` on the active row, `-1` on the
                   * rest — so a 50-row page still costs one Tab, which is what the "select/expand add
                   * NO second tab stop" rule was always protecting. A row-click table keeps its own
                   * stop for the same reason it always had one (WCAG 2.1.1: an `onClick` with no key
                   * handler is mouse-only). */
                  tabIndex={rowNav.tabIndexFor(id) ?? (rowClickable && onRowClick ? 0 : undefined)}
                  onKeyDown={(event) => {
                    // Arrows / Space / Home / End — row navigation and selection.
                    rowNav.handlerFor(id)?.(event);
                    if (event.defaultPrevented) return;
                    // Enter still ACTIVATES a row-click table. Guarded to the row itself: cells hold
                    // checkboxes, the twisty and the action menu, and Enter on a menu trigger must not
                    // also open the record.
                    if (!(rowClickable && onRowClick)) return;
                    if (event.target !== event.currentTarget) return;
                    // Space reaches here only when the row has nothing to SELECT — `useRowKeyboard`
                    // claims it otherwise. Where both apply, Space picks the row and Enter opens it.
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    activateRow();
                  }}
                  className={cn(
                    ROW_BASE,
                    geometry.row,
                    treatment === "divided" ? ROW_DIVIDER : striped && ROW_STRIPE,
                    // A striped table cannot hover to the stripe's own colour, or half its rows
                    // show no feedback.
                    selected ? ROW_SELECTED : rowHover === "none" ? undefined : treatment === "divided" ? ROW_HOVER : ROW_HOVER_STRIPED,
                    rowClickable && ROW_CLICKABLE,
                    disabled && ROW_DISABLED
                  )}
                >
                  {gutterExpander ? (
                    <td style={pinGutter ? { left: 0 } : undefined} className={cn("relative w-10", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit"))}>
                      {twisty}
                    </td>
                  ) : null}

                  {hasSelection ? (
                    <td
                      style={pinGutter ? { left: expanderWidth } : undefined}
                      className={cn("relative", geometry.gutterPx, pinGutter && cn(PIN_BASE, "bg-inherit"))}
                      // The CELL swallows the click everywhere except under `rowClick="select"`,
                      // where the row IS the select target: killing it here would leave a dead strip
                      // of gutter padding inside an otherwise fully clickable row. The control keeps
                      // its own guard below either way, so its click never toggles twice.
                      onClick={rowClickSelects ? undefined : (event) => event.stopPropagation()}
                    >
                      <span className="flex items-center" onClick={(event) => event.stopPropagation()}>
                        {selection === "multiple" ? (
                          <Checkbox aria-label={t.selectRow} checked={selected} disabled={disabled} onCheckedChange={() => table.toggleRow(id)} />
                        ) : (
                          <input
                            type="radio"
                            name={selectionName}
                            aria-label={t.selectRow}
                            checked={selected}
                            disabled={disabled}
                            onChange={() => table.selectOnly(id)}
                            className="size-4 cursor-pointer accent-bg-brand-solid"
                          />
                        )}
                      </span>
                    </td>
                  ) : null}

                  {visibleColumns.map((column, columnIndex) => {
                    const align = column.align ?? "start";
                    const mode: OverflowMode = column.overflow ?? "truncate";
                    const overflow = overflowClasses(mode, { shrinkRoot: true });
                    const pin = column.pin;
                    const indent = columnIndex === 0 && depth > 0;
                    // The tree column carries the disclosure, so chevron and label indent as one.
                    const leadsTree = isTree && columnIndex === 0;
                    const content =
                      mode === "visible" ? cellContent(column, row) : <span className={cn("block", overflow.label)}>{cellContent(column, row)}</span>;
                    return (
                      <td
                        key={column.key}
                        style={{
                          width: widthPx(column),
                          ...(pin === "start" && { left: offsets.start.get(column.key) }),
                          ...(pin === "end" && { right: offsets.end.get(column.key) }),
                          // Indentation lands on the FIRST cell, never on the row — indenting a
                          // row breaks pinning and striping.
                          ...(indent && { paddingLeft: `calc(${geometry.pxValue} + ${depth * TREE_INDENT}px)` }),
                        }}
                        className={cn(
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
                        )}
                      >
                        {leadsTree ? (
                          <span className={cn("flex items-center gap-1", ALIGN_FLEX[align])}>
                            {/* A leaf reserves the slot too, or its label would sit one twisty left
                                of its own siblings. */}
                            {twisty ?? <span aria-hidden="true" className="size-6 shrink-0" />}
                            {content}
                          </span>
                        ) : (
                          content
                        )}
                      </td>
                    );
                  })}

                  {rowActions ? (
                    <td className={cn("relative", geometry.actionsPx)} onClick={(event) => event.stopPropagation()}>
                      <div className="flex justify-end">
                        <RowActionsCell row={row} actions={rowActions} size={size} onConfirm={setPendingAction} t={t} />
                      </div>
                    </td>
                  ) : null}
                </tr>

                {detail && isOpen ? (
                  // Takes its PARENT's stripe value, which is why the stripe is computed from the
                  // row index above: it could never be inherited through `odd:`, because this row is
                  // itself a `<tbody>` child and would have taken the next value in the cadence.
                  <tr className={cn(ROW_BASE, treatment === "divided" ? ROW_DIVIDER : striped && ROW_STRIPE)}>
                    <td colSpan={columnSpan} className={cn("relative bg-secondary", geometry.px, geometry.cellPy)}>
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
            "flex flex-col items-start gap-4 px-4 md:flex-row md:items-center",
            ruleEdge(dividers, "bottom"),
            geometry.cardPy,
            size === "sm" ? "md:px-5" : "md:px-6"
          )}
        >
          <div className="flex flex-1 flex-col gap-0.5">
            <div className="flex items-center gap-2">
              {title ? <h2 className="text-md font-semibold text-primary">{title}</h2> : null}
              {badge === null || badge === undefined ? null : React.isValidElement(badge) ? (
                badge
              ) : (
                <Badge size="sm" variant="outline">
                  {badge}
                </Badge>
              )}
            </div>
            {description ? <p className="text-sm text-tertiary">{description}</p> : null}
          </div>
          {headerActions}
        </div>
      ) : null}

      {toolbar || (bulkActions && bulkActions.length > 0) ? (
        <TableToolbarBar
          dividers={dividers}
          t={t}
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
            <ScrollView
              axis={stickyHeader ? "both" : "horizontal"}
              viewportRef={scrollerRef}
              viewportClassName={SCROLLER_VIEWPORT}
              viewportStyle={maxHeight ? { maxHeight } : undefined}
            >
              {body}
            </ScrollView>
          </div>
          <div className="md:hidden">
            <TableCardStack
              table={table}
              t={t}
              dividers={dividers}
              columns={visibleColumns}
              getRowId={getRowId}
              size={size}
              selection={selection}
              rowActions={rowActions}
              expansion={expansion}
              rowClick={rowClick}
              disabledRows={disabledRows}
              loading={loading}
              loadingRows={loadingRows}
              onConfirm={setPendingAction}
              error={error}
              onRetry={onRetry}
              empty={empty}
            />
          </div>
        </>
      ) : (
        <ScrollView
          axis={stickyHeader ? "both" : "horizontal"}
          viewportRef={scrollerRef}
          viewportClassName={SCROLLER_VIEWPORT}
          viewportStyle={maxHeight ? { maxHeight } : undefined}
        >
          {body}
        </ScrollView>
      )}

      {showPagination ? (
        <div className={cn("px-4 py-3", ruleEdge(dividers, "top"), size === "sm" ? "md:px-5" : "md:px-6")}>
          <Pagination
            /* Spread FIRST, the engine's props after: the view may choose how the footer LOOKS, and
               nothing it can pass may reach what the footer is looking at. `variant` is the one
               member with a default to restate. */
            {...paginationOptions}
            variant={paginationOptions.variant ?? "numbered"}
            page={table.page}
            pageCount={table.pageCount}
            onPageChange={table.setPage}
            pageSize={table.pageSize}
            pageSizeOptions={pageSizeOptions}
            onPageSizeChange={table.setPageSize}
            totalItems={table.totalRows}
            disabled={loading}
          />
        </div>
      ) : null}

      {pendingAction ? <ConfirmAction action={pendingAction} onClose={() => setPendingAction(null)} t={t} /> : null}
    </div>
  );
}

export { type TableRowHover, type TableSize, type TableTreatment } from "./shared";
export { useTable, type UseTableResult } from "./use-table";
