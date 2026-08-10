import type { DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import type * as React from "react";

/* ────────────────────────────────────────────────────────────────────────────
 * The board's vocabulary — the declarations a caller writes, and the intents the
 * component reports back.
 *
 * **`import type` ONLY. Nothing here is erased-at-runtime by accident; it is erased by
 * construction**, so the file can be read by `dnd.ts` (pure geometry), by `keyboard.ts` (pure
 * intents) and by the view without any of them acquiring a dependency on the others.
 *
 *     grep -n "from \"react\"" columns.ts | grep -v "^.*import type"     # must return nothing
 *
 * ## What a board declares, and what it does not
 *
 * The thesis (docs/api-policy.md § the `columns` carve-out, applied to a board): the library
 * dictates the SLOT — the column box, its header, its empty state, its scroller — and the caller
 * owns what a CARD SAYS. So there is a rich vocabulary for a column here and **none at all for a
 * card**: no `title`, no `description`, no `badges`. A card is `card: (item) => ReactNode`, a node
 * the library never parses, plus the one string it genuinely has to read
 * (`getItemLabel`, for the move announcement and the drag ghost).
 *
 * This is `Table`'s `columns` carve-out with `card` substituted for `cell`, and it lands in the same
 * licensed category: **DATA → NODE**. The caller chooses what a cell/card *says*, never how the
 * table/board is *built*. One deliberate difference — `column.cell` is optional because
 * `column.value` supplies a default, while `card` is **required**, because a board has no metadata
 * vocabulary at all and an optional `card` would render empty boxes.
 * ──────────────────────────────────────────────────────────────────────────── */

/**
 * The two affordances a column header offers, as ONE object rather than two loose props.
 *
 * `add` is a **named field**, not an entry in a generic action list, because the `+` is universal on
 * boards and is always the rightmost control — a list would let a caller spell it in the wrong place
 * or twice. `menu` reuses `DropdownMenu`'s recursive item union rather than minting a second action
 * vocabulary for the same job (AGENTS §11 — the menu's rows ARE actions, and that union already
 * names every one of them).
 */
export interface KanbanColumnActions<Col extends string = string> {
  /**
   * The `+`. One icon button, pinned rightmost in the header.
   *
   * `label` is its accessible name (the glyph carries no text), and `onClick` receives the column it
   * belongs to, so one handler can serve every column.
   */
  add?: {
    label: string;
    /** Override the default `+` glyph. Component-owned chrome, so it is NOT a `leading` slot. */
    icon?: React.ReactNode;
    onClick: (columnId: Col) => void;
  };
  /** The `⋯`. Rendered through `<DropdownMenu>` — same union, same behaviours, no second grammar. */
  menu?: readonly DropdownMenuItem[];
}

/** One declared slot on the board. The column set is the enumerable thing a board is built from. */
export interface KanbanColumn<Col extends string = string> {
  /** Stable identity, and the value `getColumnId(item)` is matched against. */
  id: Col;
  title: React.ReactNode;
  /**
   * The status glyph beside the title — a caller node, so it goes through `src/lib/slot.tsx` and is
   * **never** `aria-hidden`ed (docs/slot-policy.md). The header's own chrome (the `⋯`, the `+`, the
   * collapse chevron) is component-owned and does NOT go through `<Slot>`.
   */
  leading?: React.ReactNode;
  /**
   * The header's right side, after the title and before the `⋯`/`+`. Same slot contract as
   * {@link KanbanColumn.leading} — `<Slot>`, never `aria-hidden`ed, and the caller owns the node's
   * size AND its a11y semantics.
   *
   * **This is where a count goes, and the board no longer draws one.** The header used to ship a
   * built-in count chip fed by `board.count()`, plus a `wipLimit` that turned it into `2/3` in amber
   * — both are gone, because the board was choosing what a header SAYS while this file claimed the
   * caller owns exactly that.
   *
   * **The count comes from the caller's own `items`, not from `board`.** `columns` is an INPUT to
   * `useKanban`, so `board` is still in its temporal dead zone while this node is built — a
   * `trailing: <Badge>{board.count(…)}</Badge>` throws a `ReferenceError` on the first render. The
   * caller holds `items` anyway, so the tally is theirs:
   *
   * ```tsx
   * const counts = React.useMemo(() => {
   *   const n: Record<string, number> = {};
   *   for (const t of tickets) n[t.status] = (n[t.status] ?? 0) + 1;
   *   return n;
   * }, [tickets]);
   *
   * const columns = React.useMemo(
   *   () => STAGES.map((c) => ({ ...c, trailing: <Badge seamless shape="pill" size="sm">{counts[c.id] ?? 0}</Badge> })),
   *   [counts]
   * );
   * ```
   *
   * `board.count` / `board.columnCount` are for everything evaluated AFTER the hook returns — a
   * `canMove` capacity rule (deferred, so the TDZ has closed by the time it runs), a toolbar beside
   * the board, a `<KanbanBoard>` sibling. They are also the only place `paging.total` is resolved
   * ahead of the loaded length, so a paged board's chip should read the same `total` callback the
   * caller already wrote rather than counting rows it has not fetched.
   *
   * `seamless` is the right chip recipe here for the reason it always was (AGENTS §4): it drops the
   * badge's colour AND its vertical box, so the node tracks the header's text colour by plain CSS
   * inheritance and cannot push the header's height. A coloured `<Badge>` in this slot is legal —
   * it will just set the header's height, which is now the caller's problem to see and accept.
   */
  trailing?: React.ReactNode;
  actions?: KanbanColumnActions<Col>;
  /** What the column shows at zero cards. The `<ul>` still renders, so it stays a drop target. */
  emptyMessage?: React.ReactNode;
  /**
   * Can the reader collapse this column to a rail? @default false
   *
   * Collapse is OPT-IN: most boards want every column readable at once, and a rail the caller never
   * asked for is a control that only ever hides work. Leaving it off (or `false`) hides the control
   * AND makes the column immune to `defaultCollapsedColumns` — a declaration that state could
   * override would be a lie.
   */
  collapsible?: boolean;
  /** Refuses every drop, in and out, and dims its cards. */
  disabled?: boolean;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/** One declared swimlane — a row that crosses every column. */
export interface KanbanLane<Lane extends string = string> {
  id: Lane;
  title: React.ReactNode;
  /** A caller node, same contract as {@link KanbanColumn.leading}. */
  leading?: React.ReactNode;
  /** Can the reader collapse this lane? Opt-in, same as {@link KanbanColumn.collapsible}. @default false */
  collapsible?: boolean;
}

/**
 * One addressable list of cards — the intersection of a column and a lane.
 *
 * **`lane` is `null` on an un-laned board, never `undefined`.** That is load-bearing twice: the cell
 * key stringifies it, and `undefined` is indistinguishable from a legitimately-absent property in an
 * object literal a caller builds by hand — so a typo would silently address a different cell.
 */
export interface KanbanCell<Col extends string = string, Lane extends string = string> {
  column: Col;
  lane: Lane | null;
}

export interface KanbanPosition<Col extends string = string, Lane extends string = string> extends KanbanCell<Col, Lane> {
  /**
   * **Two indices wear this one `number`, and they differ exactly where off-by-one lands.**
   *
   * - On `KanbanMove.from` it is the **source index**: the card's position in the list it is
   *   leaving, *before* removal.
   * - On `KanbanMove.to` it is the **destination index**: its position in the target list *after*
   *   the card has been removed from its source — the `arrayMove` convention.
   *
   * They agree for every cross-list move and disagree for a same-list one. Dragging `[A, B, C]`
   * index 0 to the end is `from.index: 0, to.index: 2` — **not 3**. `dnd.ts`'s `toMove()` applies
   * that correction in exactly one place and every consumer reads its output; two call sites
   * computing it independently is the classic bug this note exists to prevent. A worked example is
   * in `docs/components/kanban-board.md` § Usage.
   */
  index: number;
}

/** A card move, reported for the caller to apply. The hook holds no shadow copy of `items`. */
export interface KanbanMove<Col extends string = string, Lane extends string = string> {
  id: string;
  from: KanbanPosition<Col, Lane>;
  to: KanbanPosition<Col, Lane>;
}

/**
 * A column-order move. `index` is the destination in the `columns` array **after** the column has
 * been removed from its current position — the same `arrayMove` convention as
 * {@link KanbanPosition.index}, normalised once by `dnd.ts`'s `toColumnMove()`.
 */
export interface KanbanColumnMove<Col extends string = string> {
  id: Col;
  index: number;
}
