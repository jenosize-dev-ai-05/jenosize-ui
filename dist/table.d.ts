import * as React from 'react';
import { P as PanelDividers } from './panel-El4oI68p.js';
import { PaginationVariant, PaginationAlign, PaginationColor } from './pagination.js';
import { S as SemanticColor } from './color-CtSxc1Rh.js';
import { O as OverflowMode } from './overflow-Df0h42Oi.js';
import { DropdownMenuSeparatorItem, DropdownMenuCheckboxItem, DropdownMenuRadioItem } from './dropdown-menu.js';
import { T as TableLabels } from './labels-DPrh0se9.js';
import './rule-BqzaIwJy.js';

/** Which edge a cell's content sits against. `end` is for QUANTITIES — counts, hours, money,
 *  averages — so it also applies `tabular-nums`; figures that stack must line up digit-for-digit.
 *  It is deliberately not a general "text-align" prop: centring a column is never the right call. */
type ColumnAlign = "start" | "end";
/** Which edge a column freezes against while the table scrolls horizontally. */
type ColumnPin = "start" | "end";
type SortDirection = "asc" | "desc";
/** The whole sort state — one column at a time. Multi-column sort is deliberately not offered:
 *  it needs a priority UI no table of this size has ever earned. */
interface TableSort<K extends string = string> {
    key: K;
    dir: SortDirection;
}
/** A multi-select over the distinct values in this column. Options and their COUNTS are derived
 *  from the live rows when `options` is omitted, and the counts reflect the OTHER active filters
 *  (so they tell you what would happen if you picked one, not what already happened). */
interface FacetFilter<Row> {
    kind: "facet";
    /** Trigger label. Falls back to the column's `header` when it is a string. */
    label?: string;
    /** Fixed option set. Omit to derive from the rows. */
    options?: readonly {
        value: string;
        label?: React.ReactNode;
    }[];
    /** For array-valued cells (a user in several teams). Falls back to the column's `value`/`key`. */
    getValue?: (row: Row) => string | readonly string[] | null | undefined;
}
interface TextFilter {
    kind: "text";
    label?: string;
}
interface NumberFilter {
    kind: "number";
    label?: string;
}
interface DateRangeFilter {
    kind: "dateRange";
    label?: string;
}
type ColumnFilter<Row> = FacetFilter<Row> | TextFilter | NumberFilter | DateRangeFilter;
/** The runtime value a filter control holds, discriminated the same way as its declaration. */
type FilterValue = {
    kind: "facet";
    values: readonly string[];
} | {
    kind: "text";
    value: string;
} | {
    kind: "number";
    min?: number;
    max?: number;
} | {
    kind: "dateRange";
    from?: string;
    to?: string;
};
/** The whole filter state, keyed by column. This is what `filters` / `defaultFilters` /
 *  `onFiltersChange` speak in — a server-side table turns it into a query string. */
type TableFilters<K extends string = string> = Readonly<Partial<Record<K, FilterValue>>>;
/** One removable chip in the filter strip. */
interface ActiveFilter<K extends string = string> {
    key: K;
    label: string;
    /** What the chip reads — "Status: Active, Invited". */
    display: string;
    /** Removes just this filter. */
    clear: () => void;
}
/** How a column behaves in `responsive="cards"` mode.
 *  - `primary` — promoted into the card's title row (the name/avatar cell, typically)
 *  - `normal`  — a label/value pair in the card body (default)
 *  - `hidden`  — dropped from cards only; still rendered in the table */
type CardPriority = "primary" | "normal" | "hidden";
interface TableColumn<Row, K extends string = string> {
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
    /**
     * How the column claims horizontal space. Defaults to `"fit"`.
     *
     * - `"fit"` — size to the column's own content.
     * - a **number** — a **PROPORTION, not a pixel**. The `<table>` is always `w-full` and
     *   `table-layout` is never set, so with slack to share every declared width inflates by the
     *   SAME factor (220·240·120·96 rendered 276·301·151·120 in an 848px container, and
     *   456·497·249·199 at 1400px). Required for a pinned column: `sticky` offsets cannot be
     *   computed from an `auto` width, so a pinned column must declare a number — `"grow"`/`"fit"`
     *   warn in dev exactly like an omitted width.
     * - `"grow"` — park all the slack in THIS column. **At most one per table**, and it makes every
     *   OTHER column's declared number inert: measured pixel-identical with widths, without them,
     *   and at values wider than the content. A second `"grow"` is ignored (the leftmost column has
     *   already claimed the slack) — for several flexible columns, declare numbers on all of them
     *   and let the proportional regime share the slack instead.
     *
     * `"grow"` and a number are therefore alternatives, never a pair — which is why this is ONE
     * union and not `width` + a `grow` boolean. That pair could spell the contradiction
     * (`{ width: 220, grow: true }`) and the loser was **silent**: an inline `style.width` beats the
     * `w-full` class, so `grow` died and the table rendered as plain proportional.
     */
    width?: number | "grow" | "fit";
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
interface TableColumnGroup<Row, K extends string = string> {
    header: React.ReactNode;
    columns: readonly TableColumn<Row, K>[];
}
type TableColumns<Row, K extends string = string> = readonly (TableColumn<Row, K> | TableColumnGroup<Row, K>)[];
/** Narrow a banded group. */
declare function isColumnGroup<Row, K extends string>(entry: TableColumn<Row, K> | TableColumnGroup<Row, K>): entry is TableColumnGroup<Row, K>;
/** Flatten `columns` to its leaves, in visual order. Bands contribute their children. */
declare function flattenColumns<Row, K extends string>(columns: TableColumns<Row, K>): TableColumn<Row, K>[];
/** Whether ANY entry is a band — i.e. whether the header needs two rows. */
declare function hasColumnGroups<Row, K extends string>(columns: TableColumns<Row, K>): boolean;
/**
 * What a row expands INTO — a tree branch or a detail panel, never both.
 *
 * The `never` members are load-bearing: excess-property checking rejects
 * `{ children: […], detail: <X/> }` at the call site, so the contradiction is UNREPRESENTABLE
 * rather than merely dev-warned. A warning is not a guarantee (AGENTS §4).
 */
type RowExpansion<Row> = {
    children: readonly Row[];
    detail?: never;
} | {
    detail: React.ReactNode;
    children?: never;
};
/** Called per row. `null`/`undefined` means "leaf" — no chevron, not expandable. */
type ExpansionResolver<Row> = (row: Row) => RowExpansion<Row> | null | undefined;
/** The child rows of a tree branch, or `null` for a detail row / leaf. */
declare function expansionChildren<Row>(result: RowExpansion<Row> | null | undefined): readonly Row[] | null;
/** The detail panel of a row, or `null` for a tree branch / leaf. */
declare function expansionDetail<Row>(result: RowExpansion<Row> | null | undefined): React.ReactNode | null;
/**
 * What a click on the row BODY does.
 *
 * ONE union, not an `onRowClick` handler beside `selectOnRowClick` / `expandOnRowClick` booleans.
 * A click resolves to exactly one outcome, so the alternatives override each other and belong in a
 * single prop (AGENTS §4): the boolean spelling can express `<Table onRowClick={open}
 * selectOnRowClick />`, a contradiction only a dev-warn could police — and a warning is not a
 * guarantee. The union also gives the "nothing happens" case a NAME (`"none"`) instead of leaving
 * it as an unspellable default.
 *
 * - **`"none"`** (default) — the row is inert; only its own controls respond.
 * - **`"select"`** — toggles this row's selection, doing exactly what its checkbox/radio does.
 * - **`"expand"`** — toggles this row's disclosure, doing exactly what its chevron does.
 * - **a function** — your own handler (open the record, navigate, …).
 *
 * `"select"` / `"expand"` are a SECOND trigger for a control that stays on the row, never a
 * replacement for it: the checkbox is what shows *what is selected*, the chevron is what shows
 * *open or closed*, and both remain the keyboard path — which is why the row does not become a
 * redundant second tab stop under them. A **function** has no such control, so there the row
 * itself is focusable and answers Enter/Space (WCAG 2.1.1).
 */
type TableRowClick<Row> = "none" | "select" | "expand" | ((row: Row) => void);
/**
 * One row action — a link OR a click, never a confirmed link.
 *
 * `href` renders the control as a real `<a>` (`<Button render={<a href/>}>`, the same idiom
 * `DropdownMenu` uses), so middle-click, ⌘-click and "copy link address" all work — the things an
 * `onClick={() => router.push(…)}` silently takes away.
 *
 * The `never` members are load-bearing, exactly as in {@link RowExpansion}: a confirmation dialog
 * is a JavaScript gate, and the browser follows a link before any gate can run. So
 * `{ href, confirm }` is not a thing that could work, and it is UNREPRESENTABLE rather than
 * dev-warned — a warning is not a guarantee (AGENTS §4). Guard a destination by making it an
 * `onClick` that navigates once the confirm resolves.
 *
 * The base is spelled inline rather than as a named `RowActionBase`, so the API snapshot prints
 * the whole contract instead of a name that is not exported.
 */
type RowAction = {
    label: string;
    icon?: React.ReactNode;
    /** Fires on activation — and still fires on an `href` action, for the analytics/side-effect case. */
    onClick?: () => void;
    /** Tints the control — `error` for a destructive action. The library's ONE colour axis, so it is
     *  spelled `color` here exactly as on `Button`/`Badge`/`Callout` (it was `tone` before this pass). */
    color?: SemanticColor;
    /** A disabled action is never a link: navigation is the browser's and an `<a>` cannot be
     *  disabled, so dropping the `href` is what actually makes it inert. */
    disabled?: boolean;
    /**
     * WHY this action is disabled — a short sentence, shown only while `disabled` is true.
     *
     * It exists because a page CANNOT add it from outside. A disabled control emits no pointer
     * events, so an explanation has to hang off a focusable wrapper — and `Table` builds the trigger
     * itself, so the caller never holds an element to wrap. That asymmetry (a page can explain a
     * disabled Button, but not a disabled row action) is the whole argument for putting it here.
     *
     * How it renders is per presentation, because a tooltip is not available in both:
     *   · `icon` / `link` — a `<Tooltip>` on a focusable wrapper the cell owns. The wrapper is what
     *     keeps the explanation reachable at all: a disabled control drops out of the tab order and
     *     takes its reason with it.
     *   · `menu` — supporting text UNDER the row's label. A floating popover anchored inside an open
     *     popover is its own problem, and a menu row has somewhere to put a second line.
     * Either way it joins the control's accessible NAME, so it is announced without a hover.
     *
     * Ignored unless `disabled`. Free text a human wrote, so `string` (see `docs/type-safety-policy.md`).
     */
    disabledReason?: string;
} & ({
    href: string;
    confirm?: never;
} | {
    href?: never;
    /** Routes the action through a confirmation dialog before `onClick` fires. */
    confirm?: {
        title: string;
        description?: string;
        confirmLabel?: string;
        /**
         * The dismiss button's label. Defaults to the `table.cancel` label, so an app that has
         * declared its copy once does not repeat it per action.
         *
         * It exists beside `confirmLabel` because the pair reads as deliberate otherwise: three
         * translatable strings and then a fourth, hard-coded, on the button that means STOP — in a
         * modal asking permission to do something irreversible.
         */
        cancelLabel?: string;
    };
});
/**
 * One row in a `variant: "menu"` row-action menu.
 *
 * The `menu` variant renders through the library's own `<DropdownMenu>`, so its vocabulary is
 * DropdownMenu's — at least, and not less. It used to be strictly less: every item flattened to a
 * plain action row, which meant a ⋮ menu could not group its rows, rule a line between the safe
 * actions and the destructive one, or nest a "Move to ▸" branch, even though the component doing the
 * rendering has supported all three since it shipped. A menu that cannot say what its own menu
 * component can say is a translation layer, not an API.
 *
 * So the union substitutes {@link RowAction} for DropdownMenu's action row and reuses the rest:
 *
 * - **action row** — a `RowAction`, keeping the row-action extras a bare menu row has no idea about
 *   (`color`, `confirm`, and the disabled-drops-`href` rule).
 * - **`{ separator: true }`** · **checkbox** · **radio** — no row-action semantics to add, so these
 *   are DropdownMenu's own types, passed through untouched.
 * - **group** and **submenu** — spelled here rather than reused, because their `items` must recurse
 *   into `RowMenuItem` and NOT `DropdownMenuItem`: a `confirm`-guarded Delete nested one level deep
 *   has to keep its dialog. The submenu's icon slot is `icon`, matching `RowAction.icon` (the
 *   single-icon carve-out in AGENTS §4) rather than DropdownMenu's `leading`, so one array is
 *   written in one vocabulary.
 *
 * Discriminated structurally, in DropdownMenu's own order (`separator` → `type` → `group` →
 * `items` → action). `RowAction` declares none of those keys, so it is the fallthrough.
 */
type RowMenuItem = RowAction | DropdownMenuSeparatorItem | DropdownMenuCheckboxItem | DropdownMenuRadioItem
/** A titled cluster of rows (aria-labelledby-wired by DropdownMenu). Recursive. */
 | {
    group: React.ReactNode;
    items: readonly RowMenuItem[];
}
/** A submenu row — a `label` WITH `items`. Recursive, so it nests to any depth. */
 | {
    label: React.ReactNode;
    items: readonly RowMenuItem[];
    icon?: React.ReactNode;
    /** The branch holding the current destination — the brand mark, no `aria-current`. */
    active?: boolean;
    disabled?: boolean;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
};
/**
 * ONE row action, in the ONE place its presentation is spelled.
 *
 * There is no container `variant` and no per-table presentation switch: a row is an ARRAY of slots
 * and each slot says how it draws itself. That is what lets a single row read
 * `icon · icon · link · menu`, which the previous three-branch union could not express at all —
 * its `variant` was a property of the COLUMN, so every action in every row rendered the same way.
 *
 * **`display` is REQUIRED on every slot, with no default.** The old shape could afford one because
 * `variant` sat on the container and named the whole column at a glance; here the word appears once
 * per slot, and an omitted one makes the array read `? · ? · link · menu` — the reader has to know
 * the default to reconstruct the row. One slot, one spelling, and the row is legible top to bottom.
 * It also makes a mistyped member fail with the branch NAMED (`"icons"` is not `"icon"`) instead of
 * falling through to a default branch and then erroring about a missing `icon`, which points at the
 * wrong prop.
 *
 * - **`icon`** — a `ButtonUtility` ghost with a tooltip. **`icon` is required here: it IS the
 *   button.** An icon-less icon slot is a 32px blank that nothing can click by sight. That was not
 *   hypothetical — every demo on the Table page passed `{ label, onClick }` and the whole actions
 *   column rendered invisible. A type error, not a dev-warn, the same
 *   unrepresentable-rather-than-warned discipline `{ href, confirm }` uses above (AGENTS §4).
 * - **`link`** — a `Button variant="link"`. The label carries the meaning, so `icon` stays optional;
 *   when given it renders as the button's leading slot rather than being silently dropped.
 * - **`menu`** — a ⋮ `DropdownMenu` whose rows are {@link RowMenuItem}s: DropdownMenu's WHOLE
 *   vocabulary (groups, separators, submenus, checkbox, radio), because it IS a DropdownMenu. It
 *   sits in the SAME array as the other two and **position is the caller's** — a ⋮ is not
 *   automatically last, and nothing collapses into it behind your back.
 *
 * **There is no `max` and no auto-overflow, anywhere.** In a table the ROW is the overflow
 * mechanism; an actions cell has exactly as many controls as the caller wrote. The deleted prop was
 * not merely unused, it was wrong: it defaulted to **3**, and `slice(0, max - 1)` kept the HEAD, so
 * a 4-action row rendered its first two inline and swallowed everything from index 2 into a ⋮ nobody
 * asked for. The action that vanished was the LAST one — which by convention is the trailing
 * `color: "error"` Delete. A destructive action silently relocating into a menu is the opposite of
 * what a cap is for.
 *
 * The three members are spelled inline rather than as named types, for the same reason
 * {@link RowAction}'s base is: the API snapshot then prints the whole contract instead of a name
 * that is not exported.
 */
type RowActionSlot = 
/** The glyph IS the button, so `icon` is required. */
(RowAction & {
    display: "icon";
    icon: React.ReactNode;
    items?: never;
})
/** An inline text button. `icon`, when present, renders leading. */
 | (RowAction & {
    display: "link";
    items?: never;
}) | {
    display: "menu";
    /** The menu's rows — DropdownMenu's whole vocabulary. An empty array renders no slot. */
    items: readonly RowMenuItem[];
    /**
     * The ⋮ trigger's tooltip and accessible name. @default "Row actions"
     *
     * A `string`, not a `ReactNode`: it becomes an `aria-label`, which cannot take a node.
     */
    label?: string;
    /** A row whose menu exists but is unavailable. The trigger stays in place (so the column's
     *  right edge does not jitter row to row) and never opens — unlike `items: []`, which
     *  renders no slot at all. */
    disabled?: boolean;
    /** WHY the ⋮ is unavailable — a tooltip on a focusable wrapper the cell owns, same as an
     *  `icon` slot's. Ignored unless `disabled`; a disabled trigger opens nothing, so the reason
     *  is the only thing it CAN say. (An individual disabled ROW states its own separately.) */
    disabledReason?: string;
    onClick?: never;
    href?: never;
    confirm?: never;
    color?: never;
    icon?: never;
};
/**
 * The row-action column: a resolver, and nothing else.
 *
 * `rowActions` IS the function — there is no wrapper object left to hold options, because there are
 * none. This is the same category {@link TableColumn.cell} and {@link RowExpansion} occupy (data →
 * node, never structure), so the flat-only contract in AGENTS §11 is unchanged.
 */
type RowActions<Row> = (row: Row) => readonly RowActionSlot[];
interface BulkAction {
    label: string;
    icon?: React.ReactNode;
    color?: SemanticColor;
    onClick: (ids: ReadonlySet<string>) => void;
    /** Routes the action through the same confirmation dialog a `RowAction` uses. */
    confirm?: {
        title: string;
        description?: string;
        confirmLabel?: string;
        /** The dismiss button's label. Defaults to the `table.cancel` label, so an app that has
         *  declared its copy once does not repeat it per action. */
        cancelLabel?: string;
    };
}
interface TableToolbar {
    /** A search box filtering across every column that has a `value`/`key` yielding text. */
    search?: boolean | {
        placeholder?: string;
        label?: string;
    };
    /** The "Columns" dropdown. */
    columnVisibility?: boolean;
    /** Trailing free slot — Export, New… */
    actions?: React.ReactNode;
}

type TableSize = "sm" | "md";
/** Divider hairlines vs. alternating fills. ONE union, not a `zebra` boolean — they are two
 *  answers to a single question and only one can win (AGENTS §4). */
type TableTreatment = "divided" | "striped";
/**
 * Whether a row washes under the pointer.
 *
 * A union rather than a `rowHover?: boolean`, for the reason its sibling `rowClick` is one: the
 * OFF state gets a name (`"none"`, the same word, so the two props read alike) instead of being an
 * unspellable `{false}`, and a third answer can join without a breaking change — "highlight only
 * when the row actually does something" is a real design a boolean cannot express.
 *
 * It is orthogonal to `treatment`, which is the row's RESTING fill: fusing them would make
 * "striped, no hover" unspellable.
 */
type TableRowHover = "highlight" | "none";

/**
 * A config object that must carry at least one field — `{}` is a type error.
 *
 * WHY: a grouped config prop (`paginate`, `pagination`) is off when absent and on when present, so
 * an EMPTY object is a second spelling of "on with defaults" — exactly the redundancy the flat-only
 * rules exist to delete (AGENTS §11). `Partial<T>` admits it; this does not.
 *
 * It expands to one branch per key, each requiring that key and leaving the rest optional, so every
 * field stays reachable in any combination and excess-property checking still works.
 *
 * The one cost: a value declared as the all-optional shape does not satisfy this (TypeScript cannot
 * know a `Partial<T>` variable is non-empty). Build such config inline, or narrow at the boundary.
 */
type AtLeastOne<T> = {
    [K in keyof T]-?: Required<Pick<T, K>> & Partial<Omit<T, K>>;
}[keyof T];

/**
 * Paging, as ONE object — `useTable({ paginate: { defaultPageSize: 8 } })`.
 *
 * It is grouped because the switch and its settings have to travel together. As seven flat props
 * beside a `paginate?: boolean`, this typechecked and five of them were dead:
 *
 *     useTable({ rows, columns, getRowId, paginate: false, defaultPageSize: 8 })
 *
 * `paginate: false` turns on `manualPagination` and drops the pagination row model, so nothing reads
 * `page`/`pageSize`/`rowCount` or their seeds — the same silently-dead-prop failure a duplicate state
 * channel causes (docs/api-policy.md § one state owner), one level down. Inside the object the
 * contradiction cannot be written: `false` carries no settings.
 *
 * `manual` is deliberately NOT here — it governs sorting and filtering too, so it is not paging's.
 */
interface TablePaginateOptions {
    /** Controlled page, 1-based. */
    page?: number;
    /** Uncontrolled seed. @default 1 */
    defaultPage?: number;
    onPageChange?: (page: number) => void;
    /** Controlled rows per page. */
    pageSize?: number;
    /** Uncontrolled seed. @default 10 */
    defaultPageSize?: number;
    onPageSizeChange?: (size: number) => void;
    /** Total rows behind a `manual` table, for the page count. Ignored when client-side. */
    rowCount?: number;
}
/** How a table gets its data. `client` sorts/filters/paginates in the browser; `manual` renders
 *  exactly the rows it is given and only EMITS the intent, for a server-side backend. */
interface UseTableOptions<Row, K extends string = string> {
    rows: readonly Row[];
    columns: TableColumns<Row, K>;
    getRowId: (row: Row) => string;
    /** Server mode: we apply nothing, you receive `onSortChange`/`onPageChange`/… and re-fetch. */
    manual?: boolean;
    /**
     * Slice rows into pages, and how.
     *
     * On by default. `false` renders every filtered row; a config object is the same "on", settings
     * included. There is no `true` and no `{}` — both would be a second way to say the default
     * (see {@link AtLeastOne}).
     */
    paginate?: false | AtLeastOne<TablePaginateOptions>;
    sort?: NoInfer<TableSort<K>> | null;
    defaultSort?: NoInfer<TableSort<K>>;
    onSortChange?: (sort: TableSort<K> | null) => void;
    query?: string;
    defaultQuery?: string;
    onQueryChange?: (query: string) => void;
    /**
     * Milliseconds to hold a keystroke before the query is APPLIED — the filter in client mode, and
     * the {@link UseTableResult.appliedQuery} a `manual` table builds its request from.
     *
     * **Only the applied value lags.** `query` and `onQueryChange` stay on the keystroke, because they
     * are what the search input renders from: a controlled table feeds `query` straight back from
     * `onQueryChange`, so debouncing the EMISSION would freeze the box and drop characters. Lagging
     * the derived value instead means the toolbar needs no knowledge of this prop at all — the input
     * is live, the work is late.
     *
     * Clearing is deliberately exempt (see `appliedQuery`): an empty query applies at once.
     *
     * A duration is a genuinely open `number`, so it stays one and owes a tripwire instead —
     * `warnNonNegativeInt` reports `-1` / `1.5` rather than clamping them into something that
     * silently half-works. `0` is a real answer (apply every keystroke) and must not warn.
     *
     * @default 0
     */
    searchDebounce?: number;
    /**
     * The column filters, as one object keyed by column — the same channel `sort` and `page` have.
     *
     * It exists because `manual` mode has to be able to hear a filter move: sort emitted through
     * `onSortChange` and paging through `onPageChange`, but a filter only ever landed in internal
     * state, so a server-side table's ONLY way to notice one was to watch `table.filters` from an
     * effect. Emitting it is not the same as applying it — under `manual` the engine still filters
     * nothing, it just tells you what the user asked for.
     *
     * `onFiltersChange` receives the WHOLE next object, not the one key that moved, because that is
     * the thing a request is built from. `setFilter`'s per-key call site is unchanged.
     */
    filters?: NoInfer<TableFilters<K>>;
    defaultFilters?: NoInfer<TableFilters<K>>;
    onFiltersChange?: (filters: TableFilters<K>) => void;
    /**
     * How many rows can be selected at once — and therefore what selection MEANS here.
     *
     * It lives on the engine, not on `<Table>`, because the engine owns every piece of selection
     * state and two of its mutators are only coherent under `multiple`: with the mode on the view,
     * `selection="single"` sat happily beside a caller's own `table.selectAll()` and nothing
     * reconciled them. Now `selectAll`/`togglePage` read the mode (see their definitions), and
     * `none` means there is no selection to reach rather than one that is merely invisible.
     *
     * @default "none"
     */
    selection?: "none" | "single" | "multiple";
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
type SelectionState = "none" | "some" | "page" | "all";
interface UseTableResult<Row, K extends string = string> {
    /** The rows to render: filtered, sorted, and paginated (client mode) or verbatim (manual). */
    rows: readonly Row[];
    /** Rows after filtering, BEFORE pagination. The number a "Select all N" link quotes. */
    filteredRows: readonly Row[];
    /** `filteredRows.length`, or `rowCount` in manual mode. */
    totalRows: number;
    /** What the search input shows — always the last keystroke, never debounced. */
    query: string;
    setQuery: (query: string) => void;
    /**
     * The query the engine is actually filtering by: `query` once `searchDebounce` has elapsed, and
     * `query` itself when there is no debounce.
     *
     * A `manual` table must key its fetch on THIS — using `query` would re-request on every keystroke
     * and defeat the debounce, which is the whole reason the two values are separately named
     * (`paginate`/`pagination` precedent: distinct names for engine vs. view, never one overloaded
     * one). Emptying the box short-circuits it, so a Clear button applies with no delay.
     */
    appliedQuery: string;
    filters: TableFilters<K>;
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
    /** The mode this engine was built with — `<Table>` renders the column it implies. */
    selectionMode: "none" | "single" | "multiple";
    selection: ReadonlySet<string>;
    selectionState: SelectionState;
    /**
     * How much of the selection is on the CURRENT page — the number that makes an off-screen
     * selection visible instead of implied.
     *
     * It exists because a selection now outlives a page turn, and two views need the same fact from
     * the same place: the bulk bar splits its count with it (`12 selected · 3 on this page`), and the
     * header checkbox uses it to decide `indeterminate`. Derived from the same page id set that
     * `togglePage` writes, so a disabled or expanded-child row cannot make the two disagree — which a
     * hand-rolled `rows.filter(...)` in each view would eventually do.
     */
    selectionOnPage: number;
    /** Toggle one row. Under `single` this REPLACES the selection; under `none` it does nothing. */
    toggleRow: (id: string) => void;
    /**
     * Adds every selectable row between two ids, inclusive — what Shift+click and Shift+arrow commit.
     *
     * Additive (Shift means EXTEND), ordered by what is on screen rather than by the source array, and
     * inert outside `selection: "multiple"`. Without it the view had no engine call to make, which is
     * why range selection did not exist at all.
     */
    selectRange: (fromId: string, toId: string) => void;
    /** Replace the whole selection with one row — what `single` commits. */
    selectOnly: (id: string) => void;
    /** Select-all for the visible page. Only `multiple` has a page to select. */
    togglePage: () => void;
    /** Escalate to every filtered row. Only `multiple` has more than one row to escalate to. */
    selectAll: () => void;
    clearSelection: () => void;
    expanded: ReadonlySet<string>;
    toggleExpanded: (id: string) => void;
    expandAll: () => void;
    collapseAll: () => void;
    columnVisibility: Readonly<Record<string, boolean>>;
    toggleColumn: (key: K) => void;
    setColumnVisible: (key: K, visible: boolean) => void;
    /**
     * Server-side mode, echoed back — and what the view reads it FOR is enumerability: under `manual`
     * the engine holds one page of ids and can never name the other 230, so "Select all N" is a link
     * it must not offer. Not a styling switch; the one question is "can this instance produce every
     * id in the set?".
     */
    manual: boolean;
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
declare function useTable<Row, K extends string = string>(options: UseTableOptions<Row, K>): UseTableResult<Row, K>;

/** How a table collapses when it is wider than its container. ONE union, not a `mobileCards`
 *  boolean: `scroll` is a real named member and the default, and a third strategy can join
 *  without turning into a boolean pair. */
type TableResponsive = "scroll" | "cards";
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
interface TablePaginationOptions {
    variant?: PaginationVariant;
    align?: PaginationAlign;
    color?: PaginationColor;
    goto?: boolean;
    siblingCount?: number;
}
interface TableProps<Row, K extends string = string> {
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
    title?: React.ReactNode;
    /** A count chip beside the title. A bare string/number is wrapped in a `<Badge>`. */
    badge?: React.ReactNode;
    description?: React.ReactNode;
    /** Trailing slot in the card header — Export, New… */
    headerActions?: React.ReactNode;
    /** Accessible caption, rendered visually hidden. */
    caption?: string;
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
    loading?: boolean;
    /** @default 5 */
    loadingRows?: number;
    /** Replaces the default empty `<Callout>`. */
    empty?: React.ReactNode;
    /** Replaces the body entirely. A string becomes an error-tone `Callout`. */
    error?: React.ReactNode;
    onRetry?: () => void;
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
declare function Table<Row, K extends string = string>(props: TableProps<Row, K>): React.JSX.Element;

export { type ActiveFilter, type BulkAction, type CardPriority, type ColumnAlign, type ColumnFilter, type ColumnPin, type DateRangeFilter, type ExpansionResolver, type FacetFilter, type FilterValue, type NumberFilter, type RowAction, type RowActionSlot, type RowActions, type RowExpansion, type RowMenuItem, type SelectionState, type SortDirection, Table, type TableColumn, type TableColumnGroup, type TableColumns, type TableFilters, type TablePaginateOptions, type TablePaginationOptions, type TableProps, type TableResponsive, type TableRowClick, type TableRowHover, type TableSize, type TableSort, type TableToolbar, type TableTreatment, type TextFilter, type UseTableOptions, type UseTableResult, expansionChildren, expansionDetail, flattenColumns, hasColumnGroups, isColumnGroup, useTable };
