import type { SemanticColor } from "../../lib/color";
import type { OverflowMode } from "../../lib/overflow";
// The three item kinds a row-action menu adds NOTHING to (see `RowMenuItem`). Reused rather than
// re-declared so the table can never drift from the menu it renders through. Import-only, and
// `dropdown-menu` imports nothing from `table`, so there is no cycle.
import type { DropdownMenuCheckboxItem, DropdownMenuRadioItem, DropdownMenuSeparatorItem } from "../dropdown-menu/DropdownMenu";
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

/** The whole filter state, keyed by column. This is what `filters` / `defaultFilters` /
 *  `onFiltersChange` speak in — a server-side table turns it into a query string. */
export type TableFilters<K extends string = string> = Readonly<Partial<Record<K, FilterValue>>>;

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

/* ────────────────────────────────────────────────────────────────────── row click */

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
export type TableRowClick<Row> = "none" | "select" | "expand" | ((row: Row) => void);

/* ─────────────────────────────────────────────────────────────────── row actions */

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
export type RowAction = {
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
} & (
  | { href: string; confirm?: never }
  | {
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
    }
);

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
export type RowMenuItem =
  | RowAction
  | DropdownMenuSeparatorItem
  | DropdownMenuCheckboxItem
  | DropdownMenuRadioItem
  /** A titled cluster of rows (aria-labelledby-wired by DropdownMenu). Recursive. */
  | { group: React.ReactNode; items: readonly RowMenuItem[] }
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
/* Both inline members close `items` off explicitly, and that is not belt-and-braces: an object
 * literal loses its FRESHNESS on the way out of the resolver (it is inferred first and assignability
 * -checked second), so TypeScript's excess-property rule never sees these slots. A menu slot written
 * with `display: "link"` still by copy-paste would otherwise type-check and then render a lone link
 * while the whole menu silently vanished. A `never` is a genuine conflict, so it bites where an
 * excess property would not — the same reason `{ href, confirm }` is spelled this way. */
export type RowActionSlot =
  /** The glyph IS the button, so `icon` is required. */
  | (RowAction & { display: "icon"; icon: React.ReactNode; items?: never })
  /** An inline text button. `icon`, when present, renders leading. */
  | (RowAction & { display: "link"; items?: never })
  | {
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
      /* A menu is not an action, and these five are `never` rather than merely absent for the same
       * reason `RowAction`'s `{ href, confirm }` pair is: the realistic mistake is a COPY-PASTED
       * icon slot with `display` swapped, and absence alone only rejects a FRESH object literal —
       * `never` rejects it through a variable too. What each would have meant:
       *   `onClick` / `href` — a trigger that both opens a menu and does something else is two
       *     controls wearing one box.
       *   `confirm` — a JavaScript gate on opening a popup gates nothing.
       *   `color` — a red ⋮ mislabels a menu whose rows are mixed; a destructive ROW tints itself.
       *   `icon` — the ⋮ is this component's OWN fixed glyph, which AGENTS §4 says is not a slot.
       *     In a mixed row it is also the one mark that says "this slot is a menu and the others
       *     are actions", so making it swappable would destroy the affordance. */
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
export type RowActions<Row> = (row: Row) => readonly RowActionSlot[];

/* ────────────────────────────────────────────────────────────────── bulk actions */

export interface BulkAction {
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

/* ──────────────────────────────────────────────────────────────────── toolbar */

export interface TableToolbar {
  /** A search box filtering across every column that has a `value`/`key` yielding text. */
  search?: boolean | { placeholder?: string; label?: string };
  /** The "Columns" dropdown. */
  columnVisibility?: boolean;
  /** Trailing free slot — Export, New… */
  actions?: React.ReactNode;
}
