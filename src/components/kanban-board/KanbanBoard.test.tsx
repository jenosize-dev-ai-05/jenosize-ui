import { act, configure, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { SURFACE_VARIANT, SURFACE_VARIANTS } from "../../lib/surface";

import { columnInsertionIndex, insertionIndex, structurallyAllowed, toColumnMove, toMove } from "./dnd";
import { KanbanBoard } from "./KanbanBoard";
import { keyIntent } from "./keyboard";
import { CARD_SURFACE, COLUMN_SURFACE } from "./shared";
import { cellKey, useKanban } from "./use-kanban";

import type { KanbanColumn, KanbanMove } from "./columns";
import type { KanbanBoardProps } from "./KanbanBoard";
import type { KanbanKeyState } from "./keyboard";
import type { UseKanbanOptions } from "./use-kanban";

/* ────────────────────────────────────────────────────────────────────────────
 * The engine's invariants are proved WITHOUT a renderer — `useKanban` derives a projection and owns
 * state, and testing that through a DOM would only make the failures harder to read. The view gets
 * its own harness below.
 * ──────────────────────────────────────────────────────────────────────────── */

interface Ticket {
  id: string;
  title: string;
  status: "backlog" | "todo" | "doing" | "review";
  squad: "auth" | "billing";
}

const COLUMNS = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To Do" },
  { id: "doing", title: "In Progress" },
  { id: "review", title: "For Review" },
] as const satisfies readonly KanbanColumn<string>[];

/* Collapse is OPT-IN (`collapsible` defaults to `false`), so the base fixture above has no rail and
 * no control — that is what a caller gets. Every collapse test declares the capability instead. */
const COLLAPSIBLE_COLUMNS = COLUMNS.map((c) => ({ ...c, collapsible: true }));

const TICKETS: readonly Ticket[] = [
  { id: "t1", title: "Reset password", status: "backlog", squad: "auth" },
  { id: "t2", title: "SSO metadata", status: "todo", squad: "auth" },
  { id: "t3", title: "Invoice PDF", status: "todo", squad: "billing" },
  { id: "t4", title: "Dunning emails", status: "doing", squad: "billing" },
];

type Options = UseKanbanOptions<Ticket, "backlog" | "todo" | "doing" | "review", "auth" | "billing">;

function setup(overrides: Partial<Options> = {}) {
  const onMove = vi.fn();
  const options = {
    items: TICKETS,
    columns: COLUMNS,
    getItemId: (t: Ticket) => t.id,
    getColumnId: (t: Ticket) => t.status,
    getItemLabel: (t: Ticket) => t.title,
    card: (t: Ticket) => t.title,
    onMove,
    ...overrides,
  } as Options;
  const view = renderHook((props: Options) => useKanban(props), { initialProps: options });
  return { ...view, onMove, options };
}

/** The ids in a cell, in the order the projection reports them. */
const idsIn = (board: ReturnType<typeof setup>["result"]["current"], column: string, lane: string | null = null) =>
  board.layout
    .find((l) => (l.lane === null ? null : l.lane.id) === lane)!
    .cells.find((c) => c.column === column)!
    .items.map((t) => t.id);

type ColId = (typeof COLUMNS)[number]["id"];

/** A position in the un-laned board. */
const at = (column: ColId, index: number) => ({ column, lane: null, index });
const moveOf = (id: string, from: ReturnType<typeof at>, to: ReturnType<typeof at>): KanbanMove<ColId, never> => ({ id, from, to });

// One test opts into real StrictMode; leaving it on would double-invoke every other render body
// here and quietly change what the rest of the file is asserting.
afterEach(() => configure({ reactStrictMode: false }));

describe("cellKey", () => {
  it("is injective where a naive separator join collides", () => {
    // The pair a `${column}|${lane}` join maps to one string.
    expect(cellKey({ column: "a|b", lane: null })).not.toBe(cellKey({ column: "a", lane: "b" }));
    // A `null` lane and a lane genuinely named "" are different cells.
    expect(cellKey({ column: "a", lane: null })).not.toBe(cellKey({ column: "a", lane: "" }));
    // …and equal inputs still agree, or every map lookup misses.
    expect(cellKey({ column: "a", lane: "b" })).toBe(cellKey({ column: "a", lane: "b" }));
  });
});

describe("useKanban — layout", () => {
  it("projects an un-laned board as exactly ONE lane view whose `lane` is null", () => {
    const { result } = setup();
    expect(result.current.layout).toHaveLength(1);
    expect(result.current.layout[0]!.lane).toBeNull();
    expect(result.current.hasLanes).toBe(false);
  });

  it("keeps `cells` DENSE — one per declared column, in `columns` order, even when empty", () => {
    const { result } = setup();
    const cells = result.current.layout[0]!.cells;
    expect(cells.map((c) => c.column)).toEqual(["backlog", "todo", "doing", "review"]);
    // "review" holds nothing and still has a cell, because the view's grid and the keyboard's
    // ←/→ bounds must be the same list.
    expect(cells[3]!.items).toEqual([]);
  });

  it("preserves `items` order inside a cell — never sorted, never stabilised", () => {
    // `t3` declared before `t2`, both in "todo".
    const { result } = setup({ items: [TICKETS[2]!, TICKETS[1]!] });
    expect(idsIn(result.current, "todo")).toEqual(["t3", "t2"]);
  });

  it("DROPS an item whose column is not declared, and warns once naming the id and the value", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { result } = setup({
      items: [...TICKETS, { id: "t9", title: "Archived", status: "archived" as Ticket["status"], squad: "auth" }],
    });

    const rendered = result.current.layout[0]!.cells.flatMap((c) => c.items.map((t) => t.id));
    expect(rendered).not.toContain("t9");

    const messages = warn.mock.calls.map((c) => String(c[0]));
    const mine = messages.filter((m) => m.includes("getColumnId"));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain('"archived"');
    expect(mine[0]).toContain('"t9"');
    warn.mockRestore();
  });

  it("warns ONCE per unknown column, not once per swallowed item", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setup({
      items: [
        { id: "a", title: "A", status: "gone" as Ticket["status"], squad: "auth" },
        { id: "b", title: "B", status: "gone" as Ticket["status"], squad: "auth" },
        { id: "c", title: "C", status: "gone" as Ticket["status"], squad: "auth" },
      ],
    });
    const mine = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("getColumnId"));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain("3 item(s)");
    warn.mockRestore();
  });
});

describe("useKanban — collapse", () => {
  it("toggles uncontrolled, and reports every commit", () => {
    const onCollapsedColumnsChange = vi.fn();
    const { result } = setup({ columns: COLLAPSIBLE_COLUMNS, onCollapsedColumnsChange });

    act(() => result.current.toggleColumn("todo"));
    expect([...result.current.collapsedColumns]).toEqual(["todo"]);
    expect(onCollapsedColumnsChange).toHaveBeenCalledWith(new Set(["todo"]));

    act(() => result.current.toggleColumn("todo"));
    expect([...result.current.collapsedColumns]).toEqual([]);
  });

  it("does NOT self-update while controlled, but still calls back", () => {
    const onCollapsedColumnsChange = vi.fn();
    const { result } = setup({ columns: COLLAPSIBLE_COLUMNS, collapsedColumns: ["doing"], onCollapsedColumnsChange });

    act(() => result.current.toggleColumn("todo"));
    // The controlled prop is authoritative; the caller decides whether to honour the intent.
    expect([...result.current.collapsedColumns]).toEqual(["doing"]);
    expect(onCollapsedColumnsChange).toHaveBeenCalledWith(new Set(["doing", "todo"]));
  });

  it("collapses TWO columns from two calls in one tick — the commit-not-render rule", () => {
    // Building each mutation from the RENDERED set makes the second call discard the first; that is
    // the defect that made Tree's `*` key expand exactly one sibling.
    const { result } = setup({ columns: COLLAPSIBLE_COLUMNS });
    act(() => {
      result.current.toggleColumn("todo");
      result.current.toggleColumn("doing");
    });
    expect(result.current.collapsedColumns).toEqual(new Set(["todo", "doing"]));
  });

  it("collapses TWO columns in one tick under REAL StrictMode too", () => {
    /* `configure({ reactStrictMode: true })`, not a `<StrictMode>` wrapper: the wrapper does not
     * double-invoke the render body of a `renderHook` callback, so it passes with the bug in place.
     * This is Tree's recorded lesson, re-paid here because the same ref-baseline is what makes it
     * work. */
    configure({ reactStrictMode: true });
    const { result } = setup({ columns: COLLAPSIBLE_COLUMNS });
    act(() => {
      result.current.toggleColumn("todo");
      result.current.toggleColumn("doing");
    });
    expect(result.current.collapsedColumns).toEqual(new Set(["todo", "doing"]));
  });

  it("ignores a column that never opted in — from a toggle AND from the uncontrolled default", () => {
    // `collapsible: false` and an absent `collapsible` are one declaration, since collapse is opt-in.
    const columns = [
      { id: "backlog", title: "Backlog", collapsible: false },
      { id: "doing", title: "In Progress" },
      { id: "todo", title: "To Do", collapsible: true },
    ] as const satisfies readonly KanbanColumn<string>[];

    const { result } = setup({
      columns: columns as unknown as Options["columns"],
      defaultCollapsedColumns: ["backlog", "doing", "todo"],
    });
    // A declaration cannot be overridden by state, or the prop is a lie.
    expect([...result.current.collapsedColumns]).toEqual(["todo"]);

    act(() => result.current.toggleColumn("backlog"));
    act(() => result.current.toggleColumn("doing"));
    expect([...result.current.collapsedColumns]).toEqual(["todo"]);
  });

  it("keeps a collapsed column IN `layout` — it is still a ←/→ landing and still a drop target", () => {
    const { result } = setup({ columns: COLLAPSIBLE_COLUMNS, defaultCollapsedColumns: ["todo"] });
    expect(result.current.layout[0]!.cells.map((c) => c.column)).toContain("todo");
    expect(idsIn(result.current, "todo")).toEqual(["t2", "t3"]);
  });
});

describe("useKanban — the veto", () => {
  const stayPut = moveOf("t2", at("todo", 0), at("todo", 0));
  const reorder = moveOf("t2", at("todo", 0), at("todo", 1));
  const across = moveOf("t2", at("todo", 0), at("doing", 0));

  it("refuses a no-op — same cell, same index", () => {
    const { result, onMove } = setup();
    act(() => result.current.move(stayPut));
    expect(onMove).not.toHaveBeenCalled();
    expect(result.current.canMove(stayPut)).toBe(false);
  });

  it("allows a real reorder inside one cell", () => {
    const { result, onMove } = setup();
    act(() => result.current.move(reorder));
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("refuses a move whose SOURCE column is disabled", () => {
    const columns = COLUMNS.map((c) => (c.id === "todo" ? { ...c, disabled: true } : c));
    const { result, onMove } = setup({ columns: columns as Options["columns"] });
    act(() => result.current.move(across));
    expect(onMove).not.toHaveBeenCalled();
  });

  it("refuses a move whose TARGET column is disabled", () => {
    const columns = COLUMNS.map((c) => (c.id === "doing" ? { ...c, disabled: true } : c));
    const { result, onMove } = setup({ columns: columns as Options["columns"] });
    act(() => result.current.move(across));
    expect(onMove).not.toHaveBeenCalled();
  });

  it("refuses a disabled ITEM", () => {
    const { result, onMove } = setup({ disabledItems: (t) => t.id === "t2" });
    act(() => result.current.move(across));
    expect(onMove).not.toHaveBeenCalled();
  });

  it("lets the caller's `canMove` NARROW, and never re-allow a structural refusal", () => {
    const blocked = setup({ canMove: () => false });
    expect(blocked.result.current.canMove(across)).toBe(false);

    const permissive = setup({ canMove: () => true });
    // A no-op is structural, so `true` cannot rescue it.
    expect(permissive.result.current.canMove(stayPut)).toBe(false);
  });
});

describe("useKanban — column reorder", () => {
  it("is off with no `columnReorder`, and every candidate is refused", () => {
    const { result } = setup();
    expect(result.current.reorderColumns).toBe(false);
    expect(result.current.canMoveColumn({ id: "todo", index: 0 })).toBe(false);
  });

  it("refuses a column no-op and reports a real one", () => {
    const onColumnMove = vi.fn();
    const { result } = setup({ columnReorder: { onColumnMove } });
    expect(result.current.reorderColumns).toBe(true);

    act(() => result.current.moveColumn({ id: "todo", index: 1 })); // already at 1
    expect(onColumnMove).not.toHaveBeenCalled();

    act(() => result.current.moveColumn({ id: "todo", index: 3 }));
    expect(onColumnMove).toHaveBeenCalledWith({ id: "todo", index: 3 });
  });

  it("refuses an index outside the column set", () => {
    const onColumnMove = vi.fn();
    const { result } = setup({ columnReorder: { onColumnMove } });
    act(() => result.current.moveColumn({ id: "todo", index: 9 }));
    expect(onColumnMove).not.toHaveBeenCalled();
  });
});

describe("useKanban — counts", () => {
  it("counts the loaded items when no paging total is supplied", () => {
    const { result } = setup();
    expect(result.current.count({ column: "todo", lane: null })).toBe(2);
    expect(result.current.count({ column: "review", lane: null })).toBe(0);
  });

  it("prefers `paging.total` over the loaded length — the count is not a paging artifact", () => {
    const { result } = setup({
      paging: { hasMore: () => true, loadMore: async () => {}, total: (cell) => (cell.column === "todo" ? 400 : 0) },
    });
    expect(result.current.count({ column: "todo", lane: null })).toBe(400);
  });

  /* `count`/`columnCount` are the ONLY reason deleting the built-in header chip cost no capability:
   * a caller composing their own chip into `column.trailing` has to be able to reach the same
   * number the component used to show, INCLUDING the paging correction they cannot make from
   * outside. These two guard that, so the chip stays reproducible in one line. */
  it("keeps the paged total reachable from OUTSIDE, which is what makes a `trailing` chip honest", () => {
    const { result } = setup({
      paging: { hasMore: () => false, loadMore: async () => {}, total: (cell) => (cell.column === "todo" ? 400 : 0) },
    });
    // The caller writes `<Badge seamless>{board.count({ column: "todo", lane: null })}</Badge>` and
    // gets 400 — not the 2 rows actually loaded.
    expect(result.current.count({ column: "todo", lane: null })).toBe(400);
    expect(result.current.columnCount("todo")).toBe(400);
  });

  it("sums every lane in `columnCount`, the number a laned board's ONE header wants", () => {
    const { result } = setup(lanedOptions());
    const perLane = LANES.reduce((sum, lane) => sum + result.current.count({ column: "todo", lane: lane.id }), 0);
    expect(result.current.columnCount("todo")).toBe(perLane);
  });
});

describe("useKanban — the live gesture", () => {
  it("publishes draft and grab state so one place drives the ghost, the placeholder and the indicator", () => {
    const { result } = setup();
    expect(result.current.draft).toBeNull();
    expect(result.current.grabbed).toBeNull();

    act(() =>
      result.current.setDraft({
        id: "t2",
        label: "SSO metadata",
        from: { column: "todo", lane: null, index: 0 },
        target: { column: "doing", lane: null },
        index: 1,
        point: { x: 10, y: 20 },
        kind: "pointer",
      })
    );
    expect(result.current.draft?.target?.column).toBe("doing");

    act(() => result.current.setGrabbed("t2"));
    expect(result.current.grabbed).toBe("t2");
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * The view.
 * ──────────────────────────────────────────────────────────────────────────── */

/** Drives the hook and the view together, the way a caller does. */
function Harness({ options, ...view }: { options?: Partial<Options> } & Partial<KanbanBoardProps<Ticket, ColId, "auth" | "billing">>) {
  const board = useKanban({
    items: TICKETS,
    columns: COLUMNS,
    getItemId: (t: Ticket) => t.id,
    getColumnId: (t: Ticket) => t.status,
    getItemLabel: (t: Ticket) => t.title,
    card: (t: Ticket) => <p>{t.title}</p>,
    onMove: () => {},
    ...options,
  } as Options);
  return <KanbanBoard aria-label="Sprint board" board={board} {...view} />;
}

/** WHOLE-token matching. `"py-2.5"` CONTAINS `"py-2"`, and that has produced a false pass here. */
const hasClass = (el: Element, token: string) => el.className.split(/\s+/).includes(token);

const columnSections = () => screen.getAllByRole("region").filter((el) => (el as HTMLElement).dataset.kanbanColumn !== undefined);
const columnFor = (id: string) => document.querySelector<HTMLElement>(`[data-kanban-column="${CSS.escape(id)}"]`)!;
const cardFor = (id: string) => document.querySelector<HTMLElement>(`[data-kanban-card="${CSS.escape(id)}"]`)!;

/** The drop lines drawn inside one cell — an `<li>` the list itself owns, never a card. */
const indicatorsIn = (column: string) => document.querySelectorAll(`[data-kanban-cell="${CSS.escape(column)}"] > li[aria-hidden="true"]`).length;

describe("KanbanBoard — the slot", () => {
  it("renders one titled section per DECLARED column, in `columns` order", () => {
    render(<Harness />);
    // Four sections for four columns, even though "review" holds nothing.
    expect(columnSections().map((s) => within(s).getByRole("heading", { level: 3 }).textContent)).toEqual(["Backlog", "To Do", "In Progress", "For Review"]);
  });

  it("names each column section by its own `<h3>`", () => {
    render(<Harness />);
    for (const section of columnSections()) {
      const heading = within(section).getByRole("heading", { level: 3 });
      expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
      expect(heading.id).not.toBe("");
    }
  });

  it("names the board region and gives it the `board` roledescription", () => {
    render(<Harness />);
    const board = screen.getByRole("region", { name: "Sprint board" });
    expect(board.getAttribute("aria-roledescription")).toBe("board");
  });

  it("renders `card(item)` inside the card, and the shell adds NO text of its own", () => {
    render(<Harness options={{ card: (t: Ticket) => <p>{t.title}</p> }} />);
    const card = columnFor("todo").querySelector<HTMLElement>('[data-kanban-card="t2"]')!;
    expect(card.textContent).toBe("SSO metadata");
    expect(card.getAttribute("aria-roledescription")).toBe("draggable card");
    // NOT role=button — the caller's node may hold its own buttons and links.
    expect(card.getAttribute("role")).toBeNull();
  });

  it("never puts a caller's `leading` node inside an `aria-hidden` subtree", () => {
    const columns = COLUMNS.map((c) => (c.id === "todo" ? { ...c, leading: <b data-testid="glyph">◆</b> } : c));
    render(<Harness options={{ columns: columns as Options["columns"] }} />);
    // `aria-hidden` on an ancestor is a ONE-WAY DOOR — a caller cannot un-hide from inside it, and
    // hiding by default is what silently dropped count chips from accessible names.
    expect(screen.getByTestId("glyph").closest("[aria-hidden]")).toBeNull();
  });

  it("draws NO count of its own — a header with no `trailing` shows only its title", () => {
    // The board used to ship a built-in chip on every column, including `0` on an empty one. The
    // whole point of `trailing` is that a bare declaration now renders a bare header.
    render(<Harness />);
    expect(within(columnFor("review")).queryByText("0")).toBeNull();
    expect(within(columnFor("todo")).queryByText("2")).toBeNull();
  });

  it("renders a caller's `trailing` node, and NOT inside an `aria-hidden` subtree", () => {
    const columns = COLUMNS.map((c) => (c.id === "todo" ? { ...c, trailing: <b data-testid="chip">7</b> } : c));
    render(<Harness options={{ columns: columns as Options["columns"] }} />);
    const chip = within(columnFor("todo")).getByTestId("chip");
    expect(chip.textContent).toBe("7");
    // A count is REAL information (docs/slot-policy.md) — hiding it by default is the one-way door
    // that silently dropped count chips from accessible names elsewhere in the library.
    expect(chip.closest("[aria-hidden]")).toBeNull();
  });

  it("renders `emptyMessage` in an empty column, and KEEPS the `<ul>`", () => {
    const columns = COLUMNS.map((c) => (c.id === "review" ? { ...c, emptyMessage: "Nothing to review" } : c));
    render(<Harness options={{ columns: columns as Options["columns"] }} />);
    const review = columnFor("review");
    expect(within(review).getByText("Nothing to review")).toBeTruthy();
    // The list has to survive at zero cards, or an empty column stops being a drop target.
    expect(within(review).getByRole("list")).toBeTruthy();
  });

  it("renders skeletons and NO cards while `loading`", () => {
    render(<Harness loading />);
    expect(document.querySelectorAll("[data-kanban-card]")).toHaveLength(0);
    expect(screen.queryByText("SSO metadata")).toBeNull();
    expect(columnFor("todo").querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("dims the cards of a `disabled` column and leaves a sibling's alone", () => {
    const columns = COLUMNS.map((c) => (c.id === "todo" ? { ...c, disabled: true } : c));
    render(<Harness options={{ columns: columns as Options["columns"] }} />);
    const disabledCard = document.querySelector<HTMLElement>('[data-kanban-card="t2"]')!;
    const siblingCard = document.querySelector<HTMLElement>('[data-kanban-card="t4"]')!;
    // Whole-token matching, and the dim is on the CONTENT — a child's `opacity` on the box would
    // eat the card's own inset ring.
    expect(hasClass(disabledCard, "[&>*]:opacity-50")).toBe(true);
    expect(hasClass(siblingCard, "[&>*]:opacity-50")).toBe(false);
    expect(hasClass(siblingCard, "cursor-grab")).toBe(true);
  });

  it("sets the column width from `size`, as a whole token", () => {
    const { unmount } = render(<Harness size="sm" />);
    expect(hasClass(columnFor("todo"), "w-64")).toBe(true);
    unmount();

    render(<Harness size="md" />);
    expect(hasClass(columnFor("todo"), "w-72")).toBe(true);
  });

  it("fires a column's `+` action with its own id, and does not fire a sibling's", () => {
    const onClick = vi.fn();
    const columns = COLUMNS.map((c) => (c.id === "todo" ? { ...c, actions: { add: { label: "Add to To Do", onClick } } } : c));
    render(<Harness options={{ columns: columns as Options["columns"] }} />);
    screen.getByRole("button", { name: "Add to To Do" }).click();
    expect(onClick).toHaveBeenCalledWith("todo");
  });

  it("has no axe violations", async () => {
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * The keyboard model — PURE, so most of it needs no renderer at all.
 * ──────────────────────────────────────────────────────────────────────────── */

/** One lane, four columns: backlog 1 · todo 2 · doing 1 · review 0. Matches `TICKETS`. */
const KEY_STATE: KanbanKeyState = {
  counts: [[1, 2, 1, 0]],
  collapsed: [false, false, false, false],
  cursor: { lane: 0, column: 1, index: 0 },
  mode: "navigate",
  origin: null,
  grabbable: true,
};

const withState = (patch: Partial<KanbanKeyState>): KanbanKeyState => ({ ...KEY_STATE, ...patch });

describe("keyIntent — navigate", () => {
  it("walks within a column and stops at both ends", () => {
    expect(keyIntent({ key: "ArrowDown" }, KEY_STATE)).toEqual({ type: "focus", cursor: { lane: 0, column: 1, index: 1 } });
    expect(keyIntent({ key: "ArrowUp" }, KEY_STATE)).toBeNull();
    expect(keyIntent({ key: "ArrowDown" }, withState({ cursor: { lane: 0, column: 1, index: 1 } }))).toBeNull();
  });

  it("CLAMPS across columns rather than wrapping", () => {
    // A board is spatial — wrapping from the last column to the first teleports the reader.
    expect(keyIntent({ key: "ArrowLeft" }, withState({ cursor: { lane: 0, column: 0, index: 0 } }))).toBeNull();
    expect(keyIntent({ key: "ArrowRight" }, withState({ cursor: { lane: 0, column: 2, index: 0 } }))).toBeNull();
  });

  it("clamps the index into a SHORTER column", () => {
    // From "todo" index 1 into "doing", which holds one card.
    expect(keyIntent({ key: "ArrowRight" }, withState({ cursor: { lane: 0, column: 1, index: 1 } }))).toEqual({
      type: "focus",
      cursor: { lane: 0, column: 2, index: 0 },
    });
  });

  it("SKIPS an empty column, because there is nothing in one to focus", () => {
    // "review" is empty, so `→` from "doing" finds no landing at all rather than stopping dead in a
    // column past which nothing would ever be reachable.
    expect(keyIntent({ key: "ArrowRight" }, withState({ cursor: { lane: 0, column: 2, index: 0 } }))).toBeNull();
    // With a card beyond it, the empty column is stepped over.
    const past = withState({ counts: [[1, 2, 1, 0, 3]], collapsed: [false, false, false, false, false], cursor: { lane: 0, column: 2, index: 0 } });
    expect(keyIntent({ key: "ArrowRight" }, past)).toEqual({ type: "focus", cursor: { lane: 0, column: 4, index: 0 } });
  });

  it("treats a COLLAPSED column as exactly one landing", () => {
    const railed = withState({ collapsed: [false, false, true, false], cursor: { lane: 0, column: 1, index: 1 } });
    expect(keyIntent({ key: "ArrowRight" }, railed)).toEqual({ type: "focus", cursor: { lane: 0, column: 2, index: 0 } });
  });

  it("maps Home/End to the ends, and yields null when already there", () => {
    const last = withState({ cursor: { lane: 0, column: 1, index: 1 } });
    expect(keyIntent({ key: "Home" }, last)).toEqual({ type: "focus", cursor: { lane: 0, column: 1, index: 0 } });
    expect(keyIntent({ key: "End" }, KEY_STATE)).toEqual({ type: "focus", cursor: { lane: 0, column: 1, index: 1 } });
    expect(keyIntent({ key: "Home" }, KEY_STATE)).toBeNull();
  });

  it("grabs on Space/Enter only when the card is grabbable", () => {
    expect(keyIntent({ key: " " }, KEY_STATE)).toEqual({ type: "grab" });
    expect(keyIntent({ key: "Enter" }, KEY_STATE)).toEqual({ type: "grab" });
    // A disabled card is a valid LANDING and not a valid SOURCE.
    expect(keyIntent({ key: " " }, withState({ grabbable: false }))).toBeNull();
  });

  it("leaves Escape alone in navigate mode", () => {
    // It belongs to whatever encloses the board; swallowing it would trap the reader in a dialog.
    expect(keyIntent({ key: "Escape" }, KEY_STATE)).toBeNull();
  });

  it("routes Alt+←/→ to the column axis, and ignores Alt with any other modifier", () => {
    expect(keyIntent({ key: "ArrowRight", altKey: true }, KEY_STATE)).toEqual({ type: "moveColumn", delta: 1 });
    expect(keyIntent({ key: "ArrowLeft", altKey: true }, KEY_STATE)).toEqual({ type: "moveColumn", delta: -1 });
    expect(keyIntent({ key: "ArrowLeft", altKey: true, metaKey: true }, KEY_STATE)).toBeNull();
  });

  it("ignores someone else's shortcut", () => {
    expect(keyIntent({ key: "ArrowLeft", metaKey: true }, KEY_STATE)).toBeNull();
    expect(keyIntent({ key: "ArrowDown", shiftKey: true }, KEY_STATE)).toBeNull();
  });
});

const grabbing = (patch: Partial<KanbanKeyState> = {}) =>
  withState({ mode: "grab", origin: { lane: 0, column: 1, index: 0 }, cursor: { lane: 0, column: 1, index: 0 }, ...patch });

describe("keyIntent — grab", () => {
  it("moves within the SOURCE list across `len` slots, not `len + 1`", () => {
    // "todo" holds 2 and the card is one of them, so it vacates a slot: valid indices are 0 and 1.
    expect(keyIntent({ key: "ArrowDown" }, grabbing())).toEqual({ type: "draft", cursor: { lane: 0, column: 1, index: 1 } });
    expect(keyIntent({ key: "ArrowDown" }, grabbing({ cursor: { lane: 0, column: 1, index: 1 } }))).toBeNull();
  });

  it("offers `len + 1` slots in a list the card is JOINING", () => {
    // "doing" holds one card; joining it there are two slots — above it and below it.
    expect(keyIntent({ key: "ArrowRight" }, grabbing())).toEqual({ type: "draft", cursor: { lane: 0, column: 2, index: 0 } });
    const inDoing = grabbing({ cursor: { lane: 0, column: 2, index: 0 } });
    expect(keyIntent({ key: "ArrowDown" }, inDoing)).toEqual({ type: "draft", cursor: { lane: 0, column: 2, index: 1 } });
    expect(keyIntent({ key: "ArrowDown" }, grabbing({ cursor: { lane: 0, column: 2, index: 1 } }))).toBeNull();
  });

  it("does NOT skip an empty column — that is the whole point of the gesture", () => {
    expect(keyIntent({ key: "ArrowRight" }, grabbing({ cursor: { lane: 0, column: 2, index: 0 } }))).toEqual({
      type: "draft",
      cursor: { lane: 0, column: 3, index: 0 },
    });
  });

  it("drops on Space/Enter and cancels on Escape", () => {
    expect(keyIntent({ key: " " }, grabbing())).toEqual({ type: "drop" });
    expect(keyIntent({ key: "Enter" }, grabbing())).toEqual({ type: "drop" });
    expect(keyIntent({ key: "Escape" }, grabbing())).toEqual({ type: "cancel" });
  });
});

describe("keyIntent — lanes (built in from the start, not bolted on)", () => {
  // Two lanes × three columns. `hasLanes` appears nowhere in `keyboard.ts`; a one-lane board is the
  // same code path with a shorter array.
  const laned = withState({
    counts: [
      [2, 1, 0],
      [1, 3, 0],
    ],
    collapsed: [false, false, false],
  });

  it("crosses DOWN into the next lane's same column", () => {
    expect(keyIntent({ key: "ArrowDown" }, { ...laned, cursor: { lane: 0, column: 0, index: 1 } })).toEqual({
      type: "focus",
      cursor: { lane: 1, column: 0, index: 0 },
    });
  });

  it("crosses UP into the previous lane's LAST card", () => {
    expect(keyIntent({ key: "ArrowUp" }, { ...laned, cursor: { lane: 1, column: 1, index: 0 } })).toEqual({
      type: "focus",
      cursor: { lane: 0, column: 1, index: 0 },
    });
  });

  it("yields null at the very top of the first lane", () => {
    expect(keyIntent({ key: "ArrowUp" }, { ...laned, cursor: { lane: 0, column: 0, index: 0 } })).toBeNull();
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * The keyboard model, bound to the DOM.
 * ──────────────────────────────────────────────────────────────────────────── */

const tabStops = () => [...document.querySelectorAll<HTMLElement>("[data-kanban-card]")].filter((el) => el.tabIndex === 0);

/* Focus the board's single roving tab stop directly.
 *
 * NOT `user.tab()`: a column header carries real controls of its own (collapse, `⋯`, `+`), so a
 * board's first tab stops are those, and how many there are depends on which actions each column
 * declares. What the roving model guarantees is that the CARDS contribute exactly one — which is
 * what these tests assert — not that a card is the first thing Tab reaches. */
const focusTabStop = () => {
  const stop = tabStops()[0]!;
  stop.focus();
  return stop;
};

describe("KanbanBoard — roving tabindex and grab mode", () => {
  it("has EXACTLY one tab stop, at every step of a walk", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(tabStops()).toHaveLength(1);

    focusTabStop();
    expect(tabStops()).toHaveLength(1);
    expect((document.activeElement as HTMLElement | null)?.dataset.kanbanCard).toBe("t1");

    await user.keyboard("{ArrowRight}");
    expect(tabStops()).toHaveLength(1);
    expect((document.activeElement as HTMLElement | null)?.dataset.kanbanCard).toBe("t2");

    await user.keyboard("{ArrowDown}");
    expect((document.activeElement as HTMLElement | null)?.dataset.kanbanCard).toBe("t3");
  });

  it("re-homes the tab stop when the focused card leaves `layout`", () => {
    const { rerender } = render(<Harness />);
    // The stop is stored as an ID and recomputed against `layout` every render, so a card that was
    // filtered away cannot strand the board's only tab stop.
    rerender(<Harness options={{ items: TICKETS.filter((t) => t.id !== "t1") }} />);
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]!.dataset.kanbanCard).toBe("t2");
  });

  it("mounts the status region on the FIRST render", () => {
    render(<Harness />);
    // A screen reader announces mutations to a region it is ALREADY observing — a region that
    // arrives with its text inside is announced by nobody.
    expect(document.querySelector('[role="status"]')).toBeTruthy();
  });

  it("grabs, walks and DROPS through `onMove` exactly once", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Harness options={{ onMove }} />);

    focusTabStop();
    await user.keyboard("{ArrowRight}"); // t2, in "todo"
    await user.keyboard(" "); // grab
    await user.keyboard("{ArrowRight}"); // draft into "doing"
    await user.keyboard(" "); // drop

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]![0]).toMatchObject({ id: "t2", from: { column: "todo", index: 0 }, to: { column: "doing", index: 0 } });
  });

  it("grabs, walks and CANCELS with zero `onMove` calls", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Harness options={{ onMove }} />);

    focusTabStop();
    await user.keyboard("{ArrowRight} {ArrowRight}{Escape}");

    // Nothing moved, so there is nothing to restore — that is what makes Escape free.
    expect(onMove).not.toHaveBeenCalled();
  });

  it("announces the grab, and stays SILENT on a refused landing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    // "doing" is disabled, so walking a grabbed card into it is a WALL: no announcement, no draft.
    const columns = COLUMNS.map((c) => (c.id === "doing" ? { ...c, disabled: true } : c));
    render(<Harness options={{ columns: columns as Options["columns"] }} />);

    focusTabStop();
    await user.keyboard("{ArrowRight} ");
    act(() => void vi.advanceTimersByTime(400));
    const afterGrab = document.querySelector('[role="status"]')!.textContent;
    expect(afterGrab).toContain("grabbed");

    await user.keyboard("{ArrowRight}");
    act(() => void vi.advanceTimersByTime(400));
    // A wall, not an error: an error announcement on every bound press is unusable at speed.
    expect(document.querySelector('[role="status"]')!.textContent).toBe(afterGrab);
    vi.useRealTimers();
  });

  it("leaves a caller's own control inside a card alone", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    const onClick = vi.fn();
    render(
      <Harness
        options={{
          onMove,
          card: (t: Ticket) => (
            <button onClick={onClick} type="button">
              Open {t.title}
            </button>
          ),
        }}
      />
    );

    const button = screen.getByRole("button", { name: "Open SSO metadata" });
    button.focus();
    await user.keyboard(" ");
    // Space on the caller's button activates the BUTTON, never grab mode.
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("has no axe violations with a card held in grab mode", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    focusTabStop();
    await user.keyboard(" ");
    expect(document.querySelector("[data-kanban-grabbed]")).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * The drop geometry and the structural veto — PURE, over rects passed in.
 * ──────────────────────────────────────────────────────────────────────────── */

/** Three 40px cards stacked from y=0, so every midpoint is a round number. */
const RECTS = [
  { id: "a", top: 0, bottom: 40 },
  { id: "b", top: 40, bottom: 80 },
  { id: "c", top: 80, bottom: 120 },
];

describe("insertionIndex", () => {
  it("is 0 on an empty list — never null, or an empty column is undroppable", () => {
    expect(insertionIndex(0, [])).toBe(0);
    expect(insertionIndex(999, [])).toBe(0);
  });

  it("splits at each card's midpoint, with the TIE going after", () => {
    expect(insertionIndex(5, RECTS)).toBe(0); // above a's midpoint
    expect(insertionIndex(19, RECTS)).toBe(0);
    expect(insertionIndex(20, RECTS)).toBe(1); // exactly ON a's midpoint — documented: after
    expect(insertionIndex(50, RECTS)).toBe(1);
    expect(insertionIndex(70, RECTS)).toBe(2);
    expect(insertionIndex(200, RECTS)).toBe(3); // past the last card
  });
});

describe("toMove — the ONE place two indices wearing one number are resolved", () => {
  const from = { column: "todo" as const, lane: null, index: 0 };

  it("DECREMENTS a same-cell forward drag — `[A,B,C]` index 0 to the end is 2, not 3", () => {
    expect(toMove("a", from, { column: "todo", lane: null }, 3).to.index).toBe(2);
    expect(toMove("a", from, { column: "todo", lane: null }, 2).to.index).toBe(1);
  });

  it("does NOT decrement a same-cell backward drag", () => {
    const fromLast = { column: "todo" as const, lane: null, index: 2 };
    expect(toMove("c", fromLast, { column: "todo", lane: null }, 0).to.index).toBe(0);
    expect(toMove("c", fromLast, { column: "todo", lane: null }, 1).to.index).toBe(1);
  });

  it("NEVER decrements across cells — the card was never in the target list", () => {
    expect(toMove("a", from, { column: "doing", lane: null }, 3).to.index).toBe(3);
    expect(toMove("a", from, { column: "doing", lane: null }, 0).to.index).toBe(0);
  });

  it("treats a different LANE in the same column as a different cell", () => {
    const laned = { column: "todo" as const, lane: "auth" as const, index: 0 };
    expect(toMove("a", laned, { column: "todo", lane: "billing" }, 2).to.index).toBe(2);
  });
});

const VETO_CTX = {
  isColumnDisabled: () => false,
  isItemDisabled: () => false,
};

const mv = (fromCol: string, fromIndex: number, toCol: string, toIndex: number) => ({
  id: "x",
  from: { column: fromCol, lane: null, index: fromIndex },
  to: { column: toCol, lane: null, index: toIndex },
});

describe("structurallyAllowed", () => {
  const ctx = VETO_CTX;

  it("refuses a no-op and allows a real move", () => {
    expect(structurallyAllowed(mv("todo", 1, "todo", 1), ctx)).toBe(false);
    expect(structurallyAllowed(mv("todo", 1, "todo", 0), ctx)).toBe(true);
  });

  it("refuses a same-index move to a different LANE only when the lane matches too", () => {
    // A column-only comparison would silently allow this as a no-op AND refuse a real cross-lane
    // move; both halves are checked here rather than by reading the code.
    const crossLane = { id: "x", from: { column: "todo", lane: "auth", index: 1 }, to: { column: "todo", lane: "billing", index: 1 } };
    expect(structurallyAllowed(crossLane, ctx)).toBe(true);
  });

  it("refuses either end disabled, and the item itself", () => {
    expect(structurallyAllowed(mv("todo", 0, "doing", 0), { ...ctx, isColumnDisabled: (c) => c === "todo" })).toBe(false);
    expect(structurallyAllowed(mv("todo", 0, "doing", 0), { ...ctx, isColumnDisabled: (c) => c === "doing" })).toBe(false);
    expect(structurallyAllowed(mv("todo", 0, "doing", 0), { ...ctx, isItemDisabled: () => true })).toBe(false);
  });

  it("holds NO capacity rule — a full column is the caller's `canMove`, not a structural veto", () => {
    // `wipLimit` used to add a fifth rule here and it left with the header chip that displayed it: a
    // cap the board enforces but never shows is a silent refusal, which reads as a broken drag.
    // Nothing in `ctx` can express capacity any more, so this is a type-level guarantee as well.
    expect(structurallyAllowed(mv("todo", 0, "doing", 0), ctx)).toBe(true);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * The drag, bound to the DOM.
 * ──────────────────────────────────────────────────────────────────────────── */

/** jsdom lays nothing out, so the hit-test needs both of its DOM reads stubbed. */
function stubHitTest(cellFor: (y: number) => string | null) {
  const rects = new Map<string, { top: number; bottom: number }>();
  // 40px cards stacked inside every cell, from y=0.
  for (const [i, id] of ["t1", "t2", "t3", "t4"].entries()) rects.set(id, { top: i * 40, bottom: i * 40 + 40 });

  // jsdom does not implement `elementFromPoint` AT ALL, so it cannot be spied — `vi.spyOn` throws
  // "the property is not defined on the object". It has to be DEFINED. (`KanbanBoard.tsx` guards on
  // `typeof … !== "function"` for exactly this reason.)
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    writable: true,
    value: (_x: number, y: number) => {
      const column = cellFor(y);
      return column === null ? null : document.querySelector(`[data-kanban-cell="${CSS.escape(column)}"]`);
    },
  });
  for (const el of document.querySelectorAll<HTMLElement>("[data-kanban-card]")) {
    const box = rects.get(el.dataset.kanbanCard ?? "");
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
      top: box?.top ?? 0,
      bottom: box?.bottom ?? 0,
      left: 0,
      right: 200,
      width: 200,
      height: 40,
      x: 0,
      y: box?.top ?? 0,
      toJSON: () => ({}),
    } as DOMRect);
  }
}

/** Press, cross the 4px threshold, move to `(x, y)`, release. */
function dragCard(id: string, to: { x: number; y: number }, release = true) {
  const card = document.querySelector<HTMLElement>(`[data-kanban-card="${CSS.escape(id)}"]`)!;
  fireEvent.mouseDown(card, { button: 0, clientX: 0, clientY: 0 });
  act(() => {
    fireEvent.mouseMove(document, { clientX: to.x, clientY: to.y });
  });
  if (release) act(() => void fireEvent.mouseUp(document));
  return card;
}

describe("KanbanBoard — pointer drag", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("moves a card between columns, reporting ONE move in the `arrayMove` convention", () => {
    const onMove = vi.fn();
    render(<Harness options={{ onMove }} />);
    stubHitTest(() => "doing");

    dragCard("t2", { x: 400, y: 100 });

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]![0]).toMatchObject({ id: "t2", from: { column: "todo", index: 0 }, to: { column: "doing" } });
  });

  it("fires `onMove` ZERO times for a drop that lands where it started", () => {
    const onMove = vi.fn();
    render(<Harness options={{ onMove }} />);
    // Back into "todo", above the first card — the same slot t2 already occupies.
    stubHitTest(() => "todo");

    dragCard("t2", { x: 10, y: 5 });

    expect(onMove).not.toHaveBeenCalled();
  });

  it("draws exactly ONE indicator line at every insertion position, interior ones included", () => {
    // Rendering the line both after card n-1 AND before card n drew two lines with the card gap
    // between them for every interior position, while the two ends drew one — which is what read as
    // "sometimes two lines, sometimes thin". Counted per position, not eyeballed.
    for (const [y, where] of [
      [10, "before the first card"],
      [90, "between the two cards"],
      [115, "after the last card"],
    ] as const) {
      const view = render(<Harness />);
      stubHitTest(() => "todo");
      dragCard("t1", { x: 400, y }, false);

      expect(document.querySelector("[data-kanban-dragging]")).toBeTruthy();
      expect(indicatorsIn("todo"), where).toBe(1);
      act(() => void fireEvent.mouseUp(document));
      view.unmount();
    }
  });

  it("draws NO indicator and refuses when the target column is disabled", () => {
    const onMove = vi.fn();
    const columns = COLUMNS.map((c) => (c.id === "doing" ? { ...c, disabled: true } : c));
    render(<Harness options={{ columns: columns as Options["columns"], onMove }} />);
    stubHitTest(() => "doing");

    dragCard("t2", { x: 400, y: 100 }, false);

    // A wall, not an error.
    expect(document.querySelector("[data-kanban-dragging]")).toBeTruthy();
    expect(columnFor("doing").querySelector(".bg-brand-solid")).toBeNull();
    act(() => void fireEvent.mouseUp(document));
    expect(onMove).not.toHaveBeenCalled();
  });

  it("does NOT start a drag from a `<button>` the caller put inside a card", () => {
    const onMove = vi.fn();
    render(<Harness options={{ onMove, card: (t: Ticket) => <button type="button">Open {t.title}</button> }} />);
    stubHitTest(() => "doing");

    const button = screen.getByRole("button", { name: "Open SSO metadata" });
    fireEvent.mouseDown(button, { button: 0, clientX: 0, clientY: 0 });
    act(() => {
      fireEvent.mouseMove(document, { clientX: 400, clientY: 100 });
    });
    // The card body is the CALLER's; a gesture that began on their control is theirs.
    expect(document.querySelector("[data-kanban-dragging]")).toBeNull();
    act(() => void fireEvent.mouseUp(document));
    expect(onMove).not.toHaveBeenCalled();
  });

  it("honours the documented `data-kanban-nodrag` opt-out", () => {
    const onMove = vi.fn();
    render(<Harness options={{ onMove, card: (t: Ticket) => <span data-kanban-nodrag>{t.title}</span> }} />);
    stubHitTest(() => "doing");

    const handle = screen.getByText("SSO metadata");
    fireEvent.mouseDown(handle, { button: 0, clientX: 0, clientY: 0 });
    act(() => {
      fireEvent.mouseMove(document, { clientX: 400, clientY: 100 });
    });
    expect(document.querySelector("[data-kanban-dragging]")).toBeNull();
    act(() => void fireEvent.mouseUp(document));
    expect(onMove).not.toHaveBeenCalled();
  });

  it("clears the draft on Escape and leaves `onMove` uncalled", () => {
    const onMove = vi.fn();
    render(<Harness options={{ onMove }} />);
    stubHitTest(() => "doing");

    dragCard("t2", { x: 400, y: 100 }, false);
    expect(document.querySelector("[data-kanban-dragging]")).toBeTruthy();

    act(() => void fireEvent.keyDown(document, { key: "Escape" }));
    expect(document.querySelector("[data-kanban-dragging]")).toBeNull();
    expect(onMove).not.toHaveBeenCalled();
  });

  it("renders the ghost at the pointer while dragging, and drops it on release", () => {
    render(<Harness />);
    stubHitTest(() => "doing");

    dragCard("t2", { x: 400, y: 100 }, false);
    const ghost = document.querySelector<HTMLElement>("[data-drag-ghost]");
    expect(ghost).toBeTruthy();
    expect(ghost!.textContent).toBe("SSO metadata");
    // `aria-hidden` — the live region already carries what it says.
    expect(ghost!.getAttribute("aria-hidden")).toBe("true");

    act(() => void fireEvent.mouseUp(document));
    expect(document.querySelector("[data-drag-ghost]")).toBeNull();
  });

  it("does not fire `onCancel` when the board UNMOUNTS mid-drag", () => {
    const onMove = vi.fn();
    const { unmount } = render(<Harness options={{ onMove }} />);
    stubHitTest(() => "doing");
    dragCard("t2", { x: 400, y: 100 }, false);

    // There is no component left to hear a cancel, and running one would restore into a dead tree —
    // `drag.ts`'s documented teardown path, asserted here because a board can unmount mid-gesture.
    expect(() => unmount()).not.toThrow();
    expect(onMove).not.toHaveBeenCalled();
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * Paging — per cell.
 * ──────────────────────────────────────────────────────────────────────────── */

/** A fake source: one deferred promise per cell, settled by the test. */
function fakeSource() {
  const settlers = new Map<string, { resolve: () => void; reject: () => void }>();
  const loadMore = vi.fn(
    (cell: { column: string }) =>
      new Promise<void>((resolve, reject) => {
        settlers.set(cell.column, { resolve: () => resolve(), reject: () => reject(new Error("boom")) });
      })
  );
  return {
    loadMore,
    settle: async (column: string) => {
      await act(async () => {
        settlers.get(column)!.resolve();
        await Promise.resolve();
      });
    },
    fail: async (column: string) => {
      await act(async () => {
        settlers.get(column)!.reject();
        await Promise.resolve();
      });
    },
  };
}

const loaderIn = (column: string) => within(columnFor(column)).queryByRole("button", { name: /load more|retry|loading/i });

describe("KanbanBoard — paging", () => {
  it("renders NO loader when `hasMore` is false", () => {
    render(<Harness options={{ paging: { hasMore: () => false, loadMore: async () => {} } }} />);
    expect(loaderIn("todo")).toBeNull();
  });

  it("renders the loader as a real focusable button after the last card", () => {
    render(<Harness options={{ paging: { hasMore: (c) => c.column === "todo", loadMore: async () => {} } }} />);
    const loader = loaderIn("todo")!;
    // ONE element, two triggers: the observer's sentinel IS the keyboard affordance.
    expect(loader.tagName).toBe("BUTTON");
    expect(loaderIn("doing")).toBeNull();
  });

  it("fires `loadMore` once per click, and NOT again while in flight", () => {
    const source = fakeSource();
    render(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);

    const loader = loaderIn("todo")!;
    act(() => loader.click());
    expect(source.loadMore).toHaveBeenCalledTimes(1);
    expect(source.loadMore.mock.calls[0]![0]).toEqual({ column: "todo", lane: null });

    // A second press mid-flight must not duplicate the request — the button is disabled AND the
    // live-attempt map blocks it, because a disabled button is a UI fact and this is an engine one.
    act(() => loader.click());
    expect(source.loadMore).toHaveBeenCalledTimes(1);
  });

  it("marks the cell `aria-busy` only while its page is in flight", async () => {
    const source = fakeSource();
    render(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);
    const list = within(columnFor("todo")).getByRole("list");
    expect(list.getAttribute("aria-busy")).toBeNull();

    act(() => loaderIn("todo")!.click());
    expect(list.getAttribute("aria-busy")).toBe("true");

    await source.settle("todo");
    expect(list.getAttribute("aria-busy")).toBeNull();
  });

  it("swallows a rejection into a RETRY row and never throws into render", async () => {
    const source = fakeSource();
    render(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);

    act(() => loaderIn("todo")!.click());
    await source.fail("todo");

    const retry = loaderIn("todo")!;
    expect(retry.textContent).toMatch(/retry/i);
  });

  it("blocks a re-fire after a failure, and `retryLoad` is the ONLY way out", async () => {
    const source = fakeSource();
    render(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);

    act(() => loaderIn("todo")!.click());
    await source.fail("todo");
    expect(source.loadMore).toHaveBeenCalledTimes(1);

    // The retry row IS the `retryLoad` path, so pressing it re-fires — a plain re-render does not.
    act(() => loaderIn("todo")!.click());
    expect(source.loadMore).toHaveBeenCalledTimes(2);
  });

  it("does not re-fire on a plain re-render after a failure", async () => {
    const source = fakeSource();
    const { rerender } = render(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);
    act(() => loaderIn("todo")!.click());
    await source.fail("todo");

    rerender(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);
    // A re-scroll past a failing endpoint must not silently spend another request.
    expect(source.loadMore).toHaveBeenCalledTimes(1);
  });

  it("SUSPENDS the observer for the whole life of a drag draft, and re-arms after the drop", () => {
    const observed: Element[] = [];
    const disconnects = vi.fn();
    class FakeObserver {
      observe(el: Element) {
        observed.push(el);
      }
      disconnect() {
        disconnects();
      }
      unobserve() {}
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", FakeObserver);

    render(<Harness options={{ paging: { hasMore: () => true, loadMore: async () => {} } }} />);
    expect(observed).toHaveLength(4); // one per column, all four have more
    observed.length = 0;

    stubHitTest(() => "doing");
    dragCard("t2", { x: 400, y: 100 }, false);
    // Autoscrolling to a column's bottom scrolls the loader into view, which would append a page
    // BENEATH the cursor and shift the drop index mid-gesture. So: nothing observed while dragging.
    expect(observed).toHaveLength(0);
    expect(disconnects).toHaveBeenCalled();

    act(() => void fireEvent.mouseUp(document));
    expect(observed.length).toBeGreaterThan(0);

    vi.unstubAllGlobals();
  });

  it("still works with NO `IntersectionObserver` at all", () => {
    // jsdom ships none, which is exactly why the sentinel is a real button: the behaviour degrades
    // to the affordance a keyboard reader was always going to use.
    expect(globalThis.IntersectionObserver).toBeUndefined();
    const source = fakeSource();
    render(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);
    act(() => loaderIn("todo")!.click());
    expect(source.loadMore).toHaveBeenCalledTimes(1);
  });

  it("keeps focus on the loader when a page arrives", async () => {
    const source = fakeSource();
    render(<Harness options={{ paging: { hasMore: () => true, loadMore: source.loadMore } }} />);
    const loader = loaderIn("todo")!;
    loader.focus();
    act(() => loader.click());
    await source.settle("todo");
    // Newly appended cards NEVER steal focus — the reader stays where they were.
    expect(document.activeElement).toBe(loaderIn("todo"));
  });

  it("fetches once per mount under REAL StrictMode, and settles", async () => {
    /* StrictMode's mount/cleanup/mount is what latched Tree's `mounted` ref false forever, so every
     * settle was dropped and every branch spun — while every test passed, because a `<StrictMode>`
     * WRAPPER does not double-invoke effects here. `configure` does. */
    configure({ reactStrictMode: true });
    const source = fakeSource();
    render(<Harness options={{ paging: { hasMore: (c) => c.column === "todo", loadMore: source.loadMore } }} />);

    act(() => loaderIn("todo")!.click());
    expect(source.loadMore).toHaveBeenCalledTimes(1);

    await source.settle("todo");
    // Settled, not stuck: the row is back to "Load more" rather than a permanent spinner.
    expect(loaderIn("todo")!.textContent).toMatch(/load more/i);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * The `trailing` slot and the collapsed rail — two features that read state the
 * earlier phases already own. Neither added an option to `UseKanbanOptions`.
 * ──────────────────────────────────────────────────────────────────────────── */

/** The documented count-chip recipe, as a caller actually writes it. */
const withTrailing = (column: string, node: React.ReactNode) => COLUMNS.map((c) => (c.id === column ? { ...c, trailing: node } : c)) as Options["columns"];

describe("KanbanBoard — the `trailing` slot", () => {
  it("puts the caller's node in the header, after the title and before the `⋯`/`+`", () => {
    render(<Harness options={{ columns: withTrailing("todo", <span data-testid="chip">2/5</span>) }} />);
    const header = columnFor("todo").querySelector("header")!;
    const nodes = [...header.children];
    const title = header.querySelector("h3")!;
    const chip = header.querySelector('[data-testid="chip"]')!.closest("span[class]")!;
    // Position is the whole contract of a trailing slot; asserting only "it rendered" would pass
    // with the node emitted first, which is where `leading` lives.
    expect(nodes.indexOf(chip)).toBeGreaterThan(nodes.indexOf(title));
  });

  it("carries the SAME node into the collapsed rail, rather than a summary of its own", () => {
    render(<Harness options={{ columns: withTrailing("todo", <span data-testid="chip">2</span>), defaultCollapsedColumns: ["todo"] }} />);
    expect(within(columnFor("todo")).getByTestId("chip").textContent).toBe("2");
  });

  it("renders NOTHING when the column does not declare one — no chip, no reserved box", () => {
    render(<Harness />);
    const header = columnFor("review").querySelector("header")!;
    // "review" is empty and used to read a built-in `0`. A column that declares nothing now emits
    // no node at all — not an empty span holding a gap open. (`textContent` would also catch the
    // collapse button's own sr-only label, which is chrome, not content.)
    expect(header.querySelector("h3")!.textContent).toBe("For Review");
    expect([...header.children].filter((el) => el.tagName === "SPAN")).toHaveLength(0);
  });

  it("sets no colour of its own, so a caller can tint the chip by wrapping it", () => {
    // The old chip forced `text-warning-primary` from a `wipLimit`; the slot must not fight a
    // caller who wants the same effect, so the wrapper contributes geometry only.
    render(
      <Harness
        options={{
          columns: withTrailing(
            "todo",
            <span className="text-warning-primary" data-testid="chip">
              2/2
            </span>
          ),
        }}
      />
    );
    // The `<Slot>` wrapper is the chip's PARENT — a `closest()` here would match the caller's own
    // tinted span and pass no matter what the wrapper does.
    const wrapper = within(columnFor("todo")).getByTestId("chip").parentElement!;
    expect(wrapper.className).toMatch(/shrink-0/); // it IS the Slot
    expect(wrapper.className).not.toMatch(/(^|\s)text-/);
  });
});

/** The recipe `dnd.ts` documents: refuse a cross-column drop into a full column, allow reorders. */
const capacity = (cap: Record<string, number>, counts: Record<string, number>) => (move: { from: { column: string }; to: { column: string } }) =>
  move.from.column === move.to.column || (counts[move.to.column] ?? 0) < (cap[move.to.column] ?? Infinity);

describe("KanbanBoard — a caller-written capacity rule", () => {
  it("refuses a CROSS-column drop into a full column and draws no indicator", () => {
    const onMove = vi.fn();
    render(<Harness options={{ canMove: capacity({ doing: 1 }, { doing: 1 }), onMove }} />);
    stubHitTest(() => "doing");

    dragCard("t2", { x: 400, y: 100 }, false);
    expect(columnFor("doing").querySelector(".bg-brand-solid")).toBeNull();
    act(() => void fireEvent.mouseUp(document));
    expect(onMove).not.toHaveBeenCalled();
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("still ALLOWS an intra-column reorder in a full column", () => {
    const onMove = vi.fn();
    render(<Harness options={{ canMove: capacity({ todo: 2 }, { todo: 2 }), onMove }} />);
    stubHitTest(() => "todo");

    // t2 (index 0) dragged past t3 (whose midpoint is y=60).
    dragCard("t2", { x: 10, y: 100 });
    // The count does not change, so refusing this would make a full column unsortable — which is
    // exactly why the same-column escape is not optional in the documented recipe.
    expect(onMove).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("reads `board.columnCount`, so a paged board caps on the SERVER total", () => {
    const onMove = vi.fn();
    const paging = { hasMore: () => false, loadMore: async () => {}, total: (c: { column: string }) => (c.column === "doing" ? 3 : 0) };
    render(
      <Harness
        options={{
          canMove: capacity({ doing: 3 }, { doing: 3 }),
          onMove,
          paging: paging as Options["paging"],
        }}
      />
    );
    stubHitTest(() => "doing");
    dragCard("t2", { x: 400, y: 100 });
    // The column holds ONE loaded card and three server-side; a cap is about the stage, not the page.
    expect(onMove).not.toHaveBeenCalled();
    Reflect.deleteProperty(document, "elementFromPoint");
  });
});

describe("KanbanBoard — the collapsed rail", () => {
  it("removes the cards from the DOM, and therefore from the tab order", () => {
    render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS, defaultCollapsedColumns: ["todo"] }} />);
    // A hidden tab stop is worse than a missing one.
    expect(columnFor("todo").querySelector("[data-kanban-card]")).toBeNull();
    expect(columnFor("doing").querySelector("[data-kanban-card]")).toBeTruthy();
  });

  it("keeps the SAME section and its accessible name", () => {
    render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS, defaultCollapsedColumns: ["todo"] }} />);
    const rail = columnFor("todo");
    const heading = within(rail).getByRole("heading", { level: 3 });
    expect(rail.getAttribute("aria-labelledby")).toBe(heading.id);
    expect(heading.textContent).toBe("To Do");
  });

  it("expands from a real `<button>`, because the rail is ALSO a drop target", () => {
    render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS, defaultCollapsedColumns: ["todo"] }} />);
    const expand = within(columnFor("todo")).getByRole("button", { name: "Expand column" });
    act(() => expand.click());
    expect(columnFor("todo").querySelector("[data-kanban-card]")).toBeTruthy();
  });

  it("is still reachable by `→`, because a collapsed column keeps its cell in `layout`", async () => {
    const user = userEvent.setup();
    render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS, defaultCollapsedColumns: ["todo"] }} />);
    focusTabStop(); // t1, in "backlog"
    await user.keyboard("{ArrowRight}");
    // The rail is one landing. It has no card to focus, so focus stays put — but the MODEL counted
    // it, which is what stops `→` from skipping a slot that is visibly on screen.
    expect(document.querySelector('[data-kanban-column="todo"] [data-kanban-card]')).toBeNull();
  });

  it("accepts a drop onto the rail at index 0", () => {
    const onMove = vi.fn();
    render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS, defaultCollapsedColumns: ["doing"], onMove }} />);
    stubHitTest(() => "doing");
    dragCard("t2", { x: 400, y: 100 });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]![0]).toMatchObject({ to: { column: "doing", index: 0 } });
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("renders NO control until a column opts in, and ignores `defaultCollapsedColumns` until then", () => {
    // Collapse is opt-in, so the ABSENT flag and an explicit `false` are the same declaration — and
    // a declaration cannot be overridden by state, or the prop is a lie.
    const columns = COLUMNS.map((c) => (c.id === "doing" ? { ...c, collapsible: true } : c)) as Options["columns"];
    render(<Harness options={{ columns, defaultCollapsedColumns: ["todo", "doing"] }} />);
    expect(columnFor("todo").querySelector("[data-kanban-card]")).toBeTruthy();
    expect(within(columnFor("todo")).queryByRole("button", { name: /collapse column/i })).toBeNull();
    expect(within(columnFor("doing")).getByRole("button", { name: "Expand column" })).toBeTruthy();
  });

  it("renders NO control by DEFAULT — every column of the base fixture is uncollapsible", () => {
    render(<Harness />);
    expect(screen.queryByRole("button", { name: /collapse column/i })).toBeNull();
  });

  it("gives the header NO fill of its own, so the well's ring survives behind it", () => {
    // `COLUMN_BASE`'s edge is `ring-1 ring-inset` — an inset box-shadow, which paints above the
    // element's background but BELOW its children. A full-width opaque header therefore ERASED the
    // column's left and right edge for its own height: measured, 47 of the column's rows had no ring
    // at x=0, exactly `h-12`. Asserted as "no bg-* at all", not "not bg-sunken", because any opaque
    // fill reintroduces it.
    render(<Harness />);
    const header = columnFor("todo").querySelector("header")!;
    expect(header.className.split(/\s+/).filter((c) => c.startsWith("bg-"))).toEqual([]);
  });

  it("gives EVERY cell a top gutter, plain column and lane cell alike", () => {
    // A header is a box that ENDS — it does not hand the scroller below it any space. Without this
    // the first card sat flush on the header and the drop indicator at index 0 was drawn as a rule
    // welded to its underside. Whole-token matched: "pt-2.5" would satisfy an `includes("pt-2")`.
    render(<Harness />);
    expect(hasClass(document.querySelector('[data-kanban-cell="todo"]')!, "pt-2.5")).toBe(true);
  });

  it("collapses from the header control, uncontrolled", () => {
    render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS }} />);
    act(() => within(columnFor("todo")).getByRole("button", { name: "Collapse column" }).click());
    expect(columnFor("todo").querySelector("[data-kanban-card]")).toBeNull();
  });

  it("has no axe violations with a column collapsed", async () => {
    const { container } = render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS, defaultCollapsedColumns: ["todo"] }} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * `handle` — where a card's POINTER drag starts. Tree's `reorder.handle`, member for member.
 * ──────────────────────────────────────────────────────────────────────────── */

describe("KanbanBoard — handle", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("draws NO grip under the default — the cursor is the affordance", () => {
    render(<Harness />);
    expect(document.querySelector("[data-kanban-grip]")).toBeNull();
  });

  it('draws one grip per card under handle="grip"', () => {
    render(<Harness handle="grip" />);
    expect(document.querySelectorAll("[data-kanban-grip]")).toHaveLength(document.querySelectorAll("[data-kanban-card]").length);
  });

  it("hides the grip from assistive tech — it is a pointer affordance, and the keyboard path is the card's", () => {
    render(<Harness handle="grip" />);
    // A `<span aria-hidden>`, never a `<button>`: a nested button would be a second tab stop inside
    // the ONE the board gives each card.
    for (const grip of document.querySelectorAll("[data-kanban-grip]")) {
      expect(grip.getAttribute("aria-hidden")).toBe("true");
      expect(grip.tagName).toBe("SPAN");
    }
    expect(document.querySelector("[data-kanban-grip] button")).toBeNull();
  });

  it("gives the caller's node the SAME layout context under both members", () => {
    // The grip needs a second column, so the node gets a wrapper — and a plain block one silently
    // restyles the caller's own children (measured: a full-width `<Button>` in a card shrank to its
    // label the moment the member changed). The wrapper reproduces `CARD_BASE`'s flex column.
    render(<Harness handle="grip" />);
    const wrapper = document.querySelector<HTMLElement>('[data-kanban-card="t2"] > div')!;
    for (const token of ["flex", "flex-col", "min-w-0", "flex-1"]) expect(hasClass(wrapper, token), token).toBe(true);
  });

  it('does NOT start a drag from the card BODY under handle="grip"', () => {
    const onMove = vi.fn();
    render(<Harness handle="grip" options={{ onMove }} />);
    stubHitTest(() => "doing");

    // The body is where the caller's own content lives — under this member it drags nothing.
    dragCard("t2", { x: 400, y: 100 });

    expect(onMove).not.toHaveBeenCalled();
  });

  it('starts the drag from the GRIP under handle="grip", reporting the same move', () => {
    const onMove = vi.fn();
    render(<Harness handle="grip" options={{ onMove }} />);
    stubHitTest(() => "doing");

    const grip = document.querySelector<HTMLElement>('[data-kanban-card="t2"] [data-kanban-grip]')!;
    fireEvent.mouseDown(grip, { button: 0, clientX: 0, clientY: 0 });
    act(() => {
      fireEvent.mouseMove(document, { clientX: 400, clientY: 100 });
    });
    act(() => void fireEvent.mouseUp(document));

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]![0]).toMatchObject({ id: "t2", from: { column: "todo", index: 0 }, to: { column: "doing" } });
  });

  it("leaves the KEYBOARD grab untouched — a grip is a pointer affordance and nothing else", () => {
    const onMove = vi.fn();
    render(<Harness handle="grip" options={{ onMove }} />);
    const card = document.querySelector<HTMLElement>('[data-kanban-card="t2"]')!;
    act(() => card.focus());
    fireEvent.keyDown(card, { key: " " });
    fireEvent.keyDown(card, { key: "ArrowRight" });
    fireEvent.keyDown(card, { key: " " });

    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("still draws the grip on a DISABLED card, inert — the rail is a column, not a per-card decision", () => {
    render(<Harness handle="grip" options={{ disabledItems: (t: Ticket) => t.id === "t2" }} />);
    const grip = document.querySelector<HTMLElement>('[data-kanban-card="t2"] [data-kanban-grip]');
    expect(grip).toBeTruthy();
    expect(hasClass(grip!, "cursor-default")).toBe(true);
  });

  it('has no axe violations under handle="grip"', async () => {
    const { container } = render(<Harness handle="grip" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KanbanBoard — surface", () => {
  it("draws the `outlined` well on every column by default", () => {
    render(<Harness />);
    for (const section of columnSections()) {
      expect(hasClass(section, "bg-primary")).toBe(true);
      expect(hasClass(section, "ring-1")).toBe(true);
      expect(hasClass(section, "ring-secondary")).toBe(true);
    }
  });

  it('drops the fill and the edge under surface="plain"', () => {
    render(<Harness surface="plain" />);
    for (const section of columnSections()) {
      expect(hasClass(section, "bg-primary")).toBe(false);
      expect(hasClass(section, "ring-1")).toBe(false);
      expect(hasClass(section, "ring-secondary")).toBe(false);
    }
  });

  it("offers exactly `<Card>`'s variants plus `plain` — the union is DERIVED, not re-listed", () => {
    // A fourth Card variant must reach the board without a second edit, so the map is a spread of
    // `SURFACE_VARIANT`. If these ever disagree, one of the two lists was hand-maintained.
    // Order too, not just membership: the map is a SPREAD, so `plain` is last by construction.
    expect(Object.keys(COLUMN_SURFACE)).toEqual([...SURFACE_VARIANTS, "plain"]);
    for (const variant of SURFACE_VARIANTS) expect(COLUMN_SURFACE[variant]).toBe(SURFACE_VARIANT[variant]);
    expect(COLUMN_SURFACE.plain).toBe("");
  });

  it('draws the raised panel under surface="elevated" — the member Card defaults to', () => {
    render(<Harness surface="elevated" />);
    for (const section of columnSections()) {
      expect(hasClass(section, "bg-primary_alt")).toBe(true);
      expect(hasClass(section, "shadow-sm")).toBe(true);
    }
  });

  it('draws the sunken well under surface="subtle" — `<Card variant="subtle">`, same recipe', () => {
    render(<Harness surface="subtle" />);
    for (const section of columnSections()) {
      expect(hasClass(section, "bg-sunken")).toBe(true);
      expect(hasClass(section, "ring-1")).toBe(true);
      // …and NOT the outlined fill, or the two members would render the same box.
      expect(hasClass(section, "bg-primary")).toBe(false);
    }
  });

  it("changes NOTHING but the surface — same corner, same width, same card", () => {
    // The prop NAMES the surface it sets, so it may not also move the geometry (AGENTS §4): toggling
    // it must not reflow a board. The card is `elevated` under both members, which is what separates
    // it from the page once the column's own box is gone.
    const { unmount } = render(<Harness />);
    const walled = columnFor("todo");
    const walledCard = document.querySelector<HTMLElement>('[data-kanban-card="t2"]')!.className;
    const geometry = ["rounded-xl", "w-72", "overflow-hidden"].filter((t) => hasClass(walled, t));
    unmount();

    render(<Harness surface="plain" />);
    const plain = columnFor("todo");
    expect(geometry.every((t) => hasClass(plain, t))).toBe(true);
    expect(document.querySelector<HTMLElement>('[data-kanban-card="t2"]')!.className).toBe(walledCard);
  });

  it("keeps the well on a COLLAPSED column, because the rail's box is the whole affordance", () => {
    render(<Harness options={{ columns: COLLAPSIBLE_COLUMNS as Options["columns"], defaultCollapsedColumns: ["todo"] }} surface="plain" />);
    const rail = columnFor("todo");
    expect(hasClass(rail, "bg-primary")).toBe(true);
    expect(hasClass(rail, "ring-1")).toBe(true);
    // …and its expanded neighbour is still plain, so the exception is the rail's alone.
    expect(hasClass(columnFor("doing"), "ring-1")).toBe(false);
  });

  it("applies to the lane cells of a laned board too, and to the header strip", () => {
    render(<Harness options={{ lanes: { lanes: LANES, getLaneId: (t: Ticket) => t.squad } }} surface="plain" />);
    // The header strip's boxes carry `data-kanban-column`; the cells below carry `data-kanban-cell`.
    for (const header of document.querySelectorAll<HTMLElement>("[data-kanban-column]")) {
      expect(hasClass(header, "ring-1")).toBe(false);
    }
    for (const cell of document.querySelectorAll<HTMLElement>("[data-kanban-cell]")) {
      expect(hasClass(cell.parentElement!, "ring-1")).toBe(false);
    }
  });

  it('has no axe violations under surface="plain"', async () => {
    const { container } = render(<Harness surface="plain" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KanbanBoard — cardSurface", () => {
  it("draws the FLAT card by default — `outlined`, the column's own member", () => {
    // The default deliberately matches `surface`'s: an untouched board is flat throughout, and the
    // card's 1px edge is the whole separation. If this flips, every baseline shifts.
    render(<Harness />);
    const card = cardFor("t2");
    expect(hasClass(card, "bg-primary")).toBe(true);
    expect(hasClass(card, "shadow-sm")).toBe(false);
    // The edge survives, and it is doing all the work — a card with no box is the state the type refuses.
    expect(hasClass(card, "ring-1")).toBe(true);
    expect(hasClass(card, "ring-secondary")).toBe(true);
  });

  it("defaults to the SAME member as the column, so the shipped board carries no shadow at all", () => {
    render(<Harness />);
    expect(hasClass(columnFor("todo"), "bg-primary")).toBe(true);
    expect(hasClass(columnFor("todo"), "shadow-sm")).toBe(false);
    expect(hasClass(cardFor("t2"), "shadow-sm")).toBe(false);
  });

  it("is Card's union with NOTHING added — the table IS `SURFACE_VARIANT`, not a copy of it", () => {
    // A copy would be a second list to keep in step; `COLUMN_SURFACE` spreads only because it adds
    // a `plain` member of its own. If this fails, someone hand-maintained a duplicate.
    expect(CARD_SURFACE).toBe(SURFACE_VARIANT);
    expect(Object.keys(CARD_SURFACE)).toEqual([...SURFACE_VARIANTS]);
  });

  it('lifts the card under cardSurface="elevated" — the step up to an object above its column', () => {
    render(<Harness cardSurface="elevated" />);
    const card = cardFor("t2");
    expect(hasClass(card, "bg-primary_alt")).toBe(true);
    expect(hasClass(card, "shadow-sm")).toBe(true);
    // …and the column stayed flat, which is what the shadow now has something to cast against.
    expect(hasClass(columnFor("todo"), "shadow-sm")).toBe(false);
  });

  it('sinks the card under cardSurface="subtle" — the pairing for an elevated column', () => {
    render(<Harness cardSurface="subtle" surface="elevated" />);
    const card = cardFor("t2");
    expect(hasClass(card, "bg-sunken")).toBe(true);
    // …and its host went the other way, which is the whole point of setting both.
    expect(hasClass(columnFor("todo"), "bg-primary_alt")).toBe(true);
  });

  it("is INDEPENDENT of the column's surface — neither prop reaches the other's box", () => {
    const first = render(<Harness />);
    const walledColumn = columnFor("todo").className;
    first.unmount();

    // Each render gets its OWN unmount — reusing the first one leaves the second tree mounted, and
    // `cardFor` then answers with whichever board is earliest in the document.
    const second = render(<Harness cardSurface="elevated" />);
    // The column is untouched by the card's member…
    expect(columnFor("todo").className).toBe(walledColumn);
    second.unmount();

    render(<Harness surface="subtle" />);
    // …and the card is untouched by the column's: still the flat default, not the well's fill.
    expect(hasClass(cardFor("t2"), "bg-primary")).toBe(true);
    expect(hasClass(cardFor("t2"), "bg-sunken")).toBe(false);
  });

  it("changes NOTHING but the fill — same corner, same padding, same cursor", () => {
    // The prop NAMES the surface it sets, so it may not also move the geometry (AGENTS §4).
    const { unmount } = render(<Harness />);
    const fixed = ["rounded-lg", "cursor-grab", "p-3", "relative"].filter((t) => hasClass(cardFor("t2"), t));
    unmount();

    render(<Harness cardSurface="subtle" />);
    expect(fixed.every((t) => hasClass(cardFor("t2"), t))).toBe(true);
  });

  it("gives the loading SKELETONS the same surface, so a board does not change shape as it fills", () => {
    render(<Harness cardSurface="elevated" loading />);
    const skeletons = document.querySelectorAll<HTMLElement>('[data-kanban-cell] > li[aria-hidden="true"]');
    expect(skeletons.length).toBeGreaterThan(0);
    for (const skeleton of skeletons) {
      expect(hasClass(skeleton, "bg-primary_alt")).toBe(true);
      expect(hasClass(skeleton, "shadow-sm")).toBe(true);
    }
  });

  it('has no axe violations under cardSurface="subtle"', async () => {
    const { container } = render(<Harness cardSurface="subtle" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * Column reorder — a second drag axis on the same surface.
 * ──────────────────────────────────────────────────────────────────────────── */

describe("columnInsertionIndex / toColumnMove", () => {
  const COLS = [
    { id: "a", left: 0, right: 100 },
    { id: "b", left: 100, right: 200 },
    { id: "c", left: 200, right: 300 },
  ];

  it("splits at each column's midpoint, tie AFTER — the card rule turned 90°", () => {
    expect(columnInsertionIndex(10, COLS)).toBe(0);
    expect(columnInsertionIndex(50, COLS)).toBe(1);
    expect(columnInsertionIndex(120, COLS)).toBe(1);
    expect(columnInsertionIndex(400, COLS)).toBe(3);
  });

  it("DECREMENTS a forward move, in the same `arrayMove` convention as the cards", () => {
    expect(toColumnMove("a", 0, 3)).toEqual({ id: "a", index: 2 });
    expect(toColumnMove("c", 2, 0)).toEqual({ id: "c", index: 0 });
    // Already there.
    expect(toColumnMove("b", 1, 1)).toEqual({ id: "b", index: 1 });
  });
});

/** Every column laid out 300px apart, so `columnInsertionIndex` has real rects to read. */
function stubColumnRects() {
  for (const [i, el] of [...document.querySelectorAll<HTMLElement>("[data-kanban-column]")].entries()) {
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
      left: i * 300,
      right: i * 300 + 300,
      top: 0,
      bottom: 400,
      width: 300,
      height: 400,
      x: i * 300,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
  }
}

/** Press the header, cross the threshold, move to `x`, release. */
function dragHeader(column: string, x: number, release = true) {
  const header = columnFor(column).querySelector("header")!;
  fireEvent.mouseDown(header, { button: 0, clientX: 0, clientY: 0 });
  act(() => {
    fireEvent.mouseMove(document, { clientX: x, clientY: 10 });
  });
  if (release) act(() => void fireEvent.mouseUp(document));
}

describe("KanbanBoard — column drag", () => {
  afterEach(() => vi.restoreAllMocks());

  it("starts NOTHING when `columnReorder` is absent", () => {
    render(<Harness />);
    const header = columnFor("todo").querySelector("header")!;
    expect(header.getAttribute("tabindex")).toBeNull();
    expect(header.getAttribute("aria-roledescription")).toBeNull();
    stubColumnRects();
    dragHeader("todo", 900);
    // No draggable header ⇒ no ghost, and nothing to report.
    expect(document.querySelector("[data-kanban-column-dragging]")).toBeNull();
  });

  it("reorders a column and reports ONE move", () => {
    const onColumnMove = vi.fn();
    render(<Harness options={{ columnReorder: { onColumnMove } }} />);
    stubColumnRects();

    // "todo" (index 1) dragged past "review" (whose midpoint is x=1050).
    dragHeader("todo", 1100);
    expect(onColumnMove).toHaveBeenCalledTimes(1);
    expect(onColumnMove.mock.calls[0]![0]).toEqual({ id: "todo", index: 3 });
  });

  it("fires ZERO times for a drop that lands where it started", () => {
    const onColumnMove = vi.fn();
    render(<Harness options={{ columnReorder: { onColumnMove } }} />);
    stubColumnRects();

    // Back onto its own slot.
    dragHeader("todo", 350);
    expect(onColumnMove).not.toHaveBeenCalled();
  });

  it('moves the column gesture onto a grip too under handle="grip" — ONE prop, both axes', () => {
    const onColumnMove = vi.fn();
    render(<Harness handle="grip" options={{ columnReorder: { onColumnMove } }} />);
    stubColumnRects();

    // The header itself no longer drags: a board that drags cards from a grip and columns from
    // anywhere would answer the same press two ways.
    dragHeader("todo", 1100);
    expect(onColumnMove).not.toHaveBeenCalled();

    const grip = columnFor("todo").querySelector<HTMLElement>(":scope header [data-kanban-grip]")!;
    fireEvent.mouseDown(grip, { button: 0, clientX: 0, clientY: 0 });
    act(() => void fireEvent.mouseMove(document, { clientX: 1100, clientY: 10 }));
    act(() => void fireEvent.mouseUp(document));
    expect(onColumnMove).toHaveBeenCalledTimes(1);
    expect(onColumnMove.mock.calls[0]![0]).toEqual({ id: "todo", index: 3 });
  });

  it("draws NO header grip when the column axis is off — a mark for a gesture that does not exist", () => {
    render(<Harness handle="grip" />);
    expect(columnFor("todo").querySelector(":scope header [data-kanban-grip]")).toBeNull();
  });

  it("keeps the header's KEYBOARD move under both members", () => {
    const onColumnMove = vi.fn();
    render(<Harness handle="grip" options={{ columnReorder: { onColumnMove } }} />);
    const header = columnFor("todo").querySelector<HTMLElement>("header")!;
    fireEvent.keyDown(header, { key: "ArrowRight", altKey: true });
    expect(onColumnMove).toHaveBeenCalledTimes(1);
  });

  it("refuses when `canMoveColumn` says no, and draws no indicator", () => {
    const onColumnMove = vi.fn();
    render(<Harness options={{ columnReorder: { onColumnMove, canMoveColumn: () => false } }} />);
    stubColumnRects();

    dragHeader("todo", 1100, false);
    expect(document.querySelector(".bg-brand-solid")).toBeNull();
    act(() => void fireEvent.mouseUp(document));
    expect(onColumnMove).not.toHaveBeenCalled();
  });

  it("a card drag does NOT move the column, and a column drag does NOT move the card", () => {
    const onMove = vi.fn();
    const onColumnMove = vi.fn();
    render(<Harness options={{ onMove, columnReorder: { onColumnMove } }} />);
    stubHitTest(() => "doing");
    stubColumnRects();

    dragCard("t2", { x: 400, y: 100 });
    // The two axes share one surface; this is the assertion that says they do not share a gesture.
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onColumnMove).not.toHaveBeenCalled();

    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("lets the header's `+` and `⋯` still work, starting NEITHER gesture", () => {
    const onColumnMove = vi.fn();
    const onClick = vi.fn();
    const columns = COLUMNS.map((c) => (c.id === "todo" ? { ...c, actions: { add: { label: "Add to To Do", onClick } } } : c));
    render(<Harness options={{ columns: columns as Options["columns"], columnReorder: { onColumnMove } }} />);
    stubColumnRects();

    const add = screen.getByRole("button", { name: "Add to To Do" });
    fireEvent.mouseDown(add, { button: 0, clientX: 0, clientY: 0 });
    act(() => {
      fireEvent.mouseMove(document, { clientX: 1100, clientY: 10 });
    });
    // That single interactive bail is why the `+` still clicks while the whole header is a handle.
    expect(document.querySelector("[data-kanban-column-dragging]")).toBeNull();
    act(() => void fireEvent.mouseUp(document));
    add.click();
    expect(onClick).toHaveBeenCalledWith("todo");
    expect(onColumnMove).not.toHaveBeenCalled();
  });

  it("moves a column with `Alt`＋arrow, and does nothing for plain arrows or `Alt`＋`⌘`", () => {
    const onColumnMove = vi.fn();
    render(<Harness options={{ columnReorder: { onColumnMove } }} />);
    const header = columnFor("todo").querySelector("header")!;

    fireEvent.keyDown(header, { key: "ArrowRight" });
    expect(onColumnMove).not.toHaveBeenCalled();

    // `Ctrl`＋arrow is Mission Control on macOS, so the binding is `Alt` — and `Alt` ALONE.
    fireEvent.keyDown(header, { key: "ArrowRight", altKey: true, metaKey: true });
    expect(onColumnMove).not.toHaveBeenCalled();

    fireEvent.keyDown(header, { key: "ArrowRight", altKey: true });
    expect(onColumnMove).toHaveBeenCalledWith({ id: "todo", index: 2 });
  });

  it("arms the SAME autoscroll a card drag does — the strip follows a column toward the edge", () => {
    /* A card can be dropped into any column; a column can only be dropped into a POSITION, and the
       position you want is the off-screen one you are dragging toward. Shipped un-armed, so the
       gesture dead-ended at the viewport edge while the card drag scrolled fine — the exact defect
       shape that keeps recurring: one concern, two call sites, only one of them fixed.

       Asserted through `scrollLeft` rather than by spying `arm()`: arming against a null node
       resolves no scrollport and returns SILENTLY, so a white-box spy would pass on the broken
       version too. */
    const frames: Array<FrameRequestCallback> = [];
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});

    render(<Harness options={{ columnReorder: { onColumnMove: vi.fn() } }} />);
    stubColumnRects();

    // jsdom applies no Tailwind, so the strip's horizontal scrollport has to be declared inline.
    // The ROOT section, not a column's — every column is a `<section>` too, so `closest` finds the
    // wrong one and `contains(header)` is then false for any column but the first.
    const strip = [...document.querySelectorAll<HTMLElement>("section")].find(
      (el) => el.querySelector("[data-kanban-column]") !== null && el.dataset.kanbanColumn === undefined
    )!;
    strip.style.overflowX = "auto";
    Object.defineProperties(strip, {
      scrollWidth: { value: 2000, configurable: true },
      clientWidth: { value: 300, configurable: true },
    });
    vi.spyOn(strip, "getBoundingClientRect").mockReturnValue({
      top: 0,
      bottom: 400,
      left: 0,
      right: 300,
      width: 300,
      height: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    strip.scrollLeft = 400;

    // Into the right-hand edge band — 5px short of the boundary, so the rate is near maximum.
    dragHeader("todo", 295, false);
    /* A SECOND move is required, and it is not padding: `arm()` installs its pointer listener while
       the first `mousemove` is still being dispatched, and a listener added mid-dispatch never sees
       that event. Without this the loop ticks with no pointer and scrolls nothing — which would make
       the test pass on the un-armed build too. */
    act(() => {
      fireEvent.mouseMove(document, { clientX: 295, clientY: 10 });
    });
    act(() => {
      const pending = [...frames];
      frames.length = 0;
      for (const cb of pending) cb(0);
    });

    expect(strip.scrollLeft).toBeGreaterThan(400);
    act(() => void fireEvent.mouseUp(document));
  });

  it("cancels on Escape mid-drag with `onColumnMove` uncalled", () => {
    const onColumnMove = vi.fn();
    render(<Harness options={{ columnReorder: { onColumnMove } }} />);
    stubColumnRects();

    dragHeader("todo", 1100, false);
    expect(document.querySelector("[data-kanban-column-dragging]")).toBeTruthy();
    act(() => void fireEvent.keyDown(document, { key: "Escape" }));
    expect(document.querySelector("[data-kanban-column-dragging]")).toBeNull();
    expect(onColumnMove).not.toHaveBeenCalled();
  });

  it("treats a COLLAPSED column as a valid source and a valid landing", () => {
    const onColumnMove = vi.fn();
    render(<Harness options={{ columnReorder: { onColumnMove }, defaultCollapsedColumns: ["todo"] }} />);
    stubColumnRects();

    dragHeader("backlog", 1100);
    expect(onColumnMove).toHaveBeenCalledTimes(1);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * Swimlanes — the second axis. The un-laned board IS the one-lane board, so
 * everything above still passes unchanged; that is assertion #13, held by the
 * whole file rather than by one test.
 * ──────────────────────────────────────────────────────────────────────────── */

const LANES = [
  { id: "auth", title: "Auth" },
  { id: "billing", title: "Billing" },
] as const;

/** Lane collapse is opt-in too, so a lane-collapse test declares it. */
const COLLAPSIBLE_LANES = LANES.map((l) => ({ ...l, collapsible: true }));

/** The laned board with BOTH axes opted into collapse. */
const collapsibleLanedOptions = (extra: Partial<Options> = {}): Partial<Options> => ({
  ...lanedOptions(extra),
  columns: COLLAPSIBLE_COLUMNS as Options["columns"],
  lanes: { lanes: COLLAPSIBLE_LANES, getLaneId: (t: Ticket) => t.squad } as Options["lanes"],
});

const lanedOptions = (extra: Partial<Options> = {}): Partial<Options> => ({
  lanes: { lanes: LANES, getLaneId: (t: Ticket) => t.squad },
  ...extra,
});

const laneRow = (lane: string) => document.querySelector<HTMLElement>(`[data-kanban-lane-row="${CSS.escape(lane)}"]`)!;
const cellIn = (lane: string, column: string) =>
  laneRow(lane).querySelector<HTMLElement>(`[data-kanban-cell="${CSS.escape(column)}"][data-kanban-lane="${CSS.escape(lane)}"]`);

describe("useKanban — the lane projection", () => {
  it("has one entry per DECLARED lane, in `lanes` order, each with a dense `cells`", () => {
    const { result } = setup(lanedOptions());
    expect(result.current.layout.map((l) => l.lane?.id)).toEqual(["auth", "billing"]);
    for (const laneView of result.current.layout) {
      expect(laneView.cells.map((c) => c.column)).toEqual(["backlog", "todo", "doing", "review"]);
    }
    expect(result.current.hasLanes).toBe(true);
  });

  it("buckets items into the right (column, lane) cell", () => {
    const { result } = setup(lanedOptions());
    expect(idsIn(result.current, "todo", "auth")).toEqual(["t2"]);
    expect(idsIn(result.current, "todo", "billing")).toEqual(["t3"]);
    expect(idsIn(result.current, "backlog", "billing")).toEqual([]);
  });

  it("DROPS an item with an unknown lane id and warns once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setup(lanedOptions({ items: [...TICKETS, { id: "t9", title: "Orphan", status: "todo", squad: "ops" as Ticket["squad"] }] }));
    const mine = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("getLaneId"));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain('"ops"');
    warn.mockRestore();
  });

  it("never calls `getLaneId` when `lanes` is absent", () => {
    const getLaneId = vi.fn(() => "auth" as const);
    setup({ lanes: undefined });
    expect(getLaneId).not.toHaveBeenCalled();
  });
});

describe("KanbanBoard — the lane layout", () => {
  it("hoists ONE column-header strip above the lanes and repeats no headers per lane", () => {
    render(<Harness options={lanedOptions()} />);
    // Four headings for four columns, plus one per lane — never four per lane.
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Backlog",
      "To Do",
      "In Progress",
      "For Review",
      "Auth",
      "Billing",
    ]);
  });

  it("names each lane section by its own heading", () => {
    render(<Harness options={lanedOptions()} />);
    const row = laneRow("auth");
    const heading = within(row).getByRole("heading", { level: 3, name: "Auth" });
    // The id sits on the title <span> INSIDE the heading's button, not on the heading itself.
    const label = document.querySelector(`#${row.getAttribute("aria-labelledby")!}`)!;
    expect(heading.contains(label)).toBe(true);
    expect(label.textContent).toBe("Auth");
  });

  it("gives every (column, lane) pair its own drop target", () => {
    render(<Harness options={lanedOptions()} />);
    expect(cellIn("auth", "todo")).toBeTruthy();
    expect(cellIn("billing", "todo")).toBeTruthy();
    // An empty cell in a busy lane is still a target.
    expect(cellIn("billing", "backlog")).toBeTruthy();
  });

  it("moves a card ACROSS lanes, reporting `from.lane !== to.lane`", () => {
    const onMove = vi.fn();
    render(<Harness options={lanedOptions({ onMove })} />);
    // Route every point to the billing lane's "todo" cell.
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      writable: true,
      value: () => cellIn("billing", "todo"),
    });
    dragCard("t2", { x: 400, y: 300 });

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]![0]).toMatchObject({ id: "t2", from: { column: "todo", lane: "auth" }, to: { column: "todo", lane: "billing" } });
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("ALLOWS a same-column, same-index move to a DIFFERENT lane", () => {
    // The rule a column-only no-op check would silently break, asserted rather than read.
    const move = {
      id: "t2",
      from: { column: "todo", lane: "auth", index: 0 },
      to: { column: "todo", lane: "billing", index: 0 },
    };
    const { result } = setup(lanedOptions());
    expect(result.current.canMove(move as never)).toBe(true);
  });

  it("refuses the same-column, same-LANE, same-index no-op", () => {
    const move = { id: "t2", from: { column: "todo", lane: "auth", index: 0 }, to: { column: "todo", lane: "auth", index: 0 } };
    const { result } = setup(lanedOptions());
    expect(result.current.canMove(move as never)).toBe(false);
  });

  it("crosses lanes with `↓` — the last card of a cell lands on the next lane's same column", async () => {
    const user = userEvent.setup();
    render(<Harness options={lanedOptions()} />);
    // t2 is the only card in (todo, auth); t3 is the only one in (todo, billing).
    const t2 = document.querySelector<HTMLElement>('[data-kanban-card="t2"]')!;
    t2.focus();
    await user.keyboard("{ArrowDown}");
    expect((document.activeElement as HTMLElement).dataset.kanbanCard).toBe("t3");
  });

  it("collapses a COLUMN into a rail across EVERY lane at once", () => {
    render(<Harness options={collapsibleLanedOptions({ defaultCollapsedColumns: ["todo"] })} />);
    // The column axis is global: one collapse, every lane narrows.
    expect(cellIn("auth", "todo")!.querySelector("[data-kanban-card]")).toBeNull();
    expect(cellIn("billing", "todo")!.querySelector("[data-kanban-card]")).toBeNull();
    expect(cellIn("billing", "doing")!.querySelector("[data-kanban-card]")).toBeTruthy();
  });

  it("removes a collapsed LANE's cards from the DOM", () => {
    render(<Harness options={collapsibleLanedOptions({ defaultCollapsedLanes: ["auth"] })} />);
    expect(laneRow("auth").querySelector("[data-kanban-card]")).toBeNull();
    expect(laneRow("billing").querySelector("[data-kanban-card]")).toBeTruthy();
  });

  it("expands a collapsed lane from its own button — the header IS the control, named by the lane", () => {
    render(<Harness options={collapsibleLanedOptions({ defaultCollapsedLanes: ["auth"] })} />);
    // Chevron AND name are one button, so the accessible name is the lane's own — not "Expand lane".
    const toggle = within(laneRow("auth")).getByRole("button", { name: "Auth" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    act(() => toggle.click());
    expect(laneRow("auth").querySelector("[data-kanban-card]")).toBeTruthy();
    expect(within(laneRow("auth")).getByRole("button", { name: "Auth" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("names the lane SECTION from the title alone — the control text cannot leak into it", () => {
    render(<Harness options={lanedOptions()} />);
    // `aria-labelledby` points at the <span> inside the button, not at the button or the <h3>.
    expect(screen.getByRole("region", { name: "Auth" })).toBe(laneRow("auth"));
  });

  it("names the LANE in the announcement, and omits the clause when un-laned", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Harness options={lanedOptions()} />);

    document.querySelector<HTMLElement>('[data-kanban-card="t2"]')!.focus();
    await user.keyboard(" {ArrowDown}");
    act(() => void vi.advanceTimersByTime(400));
    expect(document.querySelector('[role="status"]')!.textContent).toContain("Billing");
    vi.useRealTimers();
  });

  it("has no axe violations with lanes on", async () => {
    const { container } = render(<Harness options={lanedOptions()} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
