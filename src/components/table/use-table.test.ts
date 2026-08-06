import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useTable } from "./use-table";

import type { TableColumns } from "./columns";

/* The state layer's contract, asserted WITHOUT rendering a table.
 *
 * These are the bugs every hand-rolled table ships: you filter down to three rows while stranded
 * on page seven and get a blank grid; you select rows, change the filter, and act on ids that are
 * no longer visible. They belong to the hook, so they are tested against the hook. */

interface User {
  id: string;
  name: string;
  status: "active" | "invited" | "archived";
  seats: number;
}

const COLUMNS: TableColumns<User, "name" | "status" | "seats"> = [
  { key: "name", header: "Name", sortable: true },
  { key: "status", header: "Status", filter: { kind: "facet" } },
  { key: "seats", header: "Seats", sortable: true, filter: { kind: "number" } },
];

const STATUSES = ["active", "invited", "archived"] as const;

function makeUsers(n: number): User[] {
  return Array.from({ length: n }, (_, i) => ({
    id: String(i + 1),
    name: `User ${String(i + 1).padStart(3, "0")}`,
    status: STATUSES[i % 3]!,
    seats: (i % 7) + 1,
  }));
}

function setup(overrides: Partial<Parameters<typeof useTable<User, "name" | "status" | "seats">>[0]> = {}, rowCount = 100) {
  // `paginate` is one object, so a spread would CLOBBER the group: an override naming only `page`
  // would drop the size below with it. Merge into it instead, and let `false` through whole.
  const { paginate, ...rest } = overrides;
  return renderHook(() =>
    useTable<User, "name" | "status" | "seats">({
      rows: makeUsers(rowCount),
      columns: COLUMNS,
      getRowId: (row) => row.id,
      paginate: paginate === false ? false : { defaultPageSize: 10, ...paginate },
      // The mode is engine config now, and it BINDS the mutators — so the default here is the one
      // that leaves them all live. `selection: "none"` is a real state, asserted on its own below.
      selection: "multiple",
      ...rest,
    })
  );
}

describe("useTable — pagination invariants", () => {
  it("resets to page 1 when a filter is applied", () => {
    const { result } = setup();
    act(() => result.current.setPage(5));
    expect(result.current.page).toBe(5);

    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    expect(result.current.page).toBe(1);
  });

  it("resets to page 1 when the search query changes", () => {
    const { result } = setup();
    act(() => result.current.setPage(4));
    act(() => result.current.setQuery("User 01"));
    expect(result.current.page).toBe(1);
  });

  it("resets to page 1 when the page size changes", () => {
    const { result } = setup();
    act(() => result.current.setPage(6));
    act(() => result.current.setPageSize(25));
    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(25);
  });

  it("PRESERVES the page when sorting — re-ordering is not re-scoping", () => {
    const { result } = setup();
    act(() => result.current.setPage(3));
    act(() => result.current.setSort({ key: "name", dir: "desc" }));
    expect(result.current.page).toBe(3);
  });

  it("clamps the page when the filtered set shrinks beneath it", () => {
    // 100 rows @ 10/page = 10 pages. Sitting on page 9, filter down to ~33 rows = 4 pages.
    const { result } = setup();
    act(() => result.current.setPage(9));
    expect(result.current.page).toBe(9);

    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    expect(result.current.page).toBe(1);
    expect(result.current.pageCount).toBe(4);
  });

  it("clamps rather than blanking when a controlled page falls out of range", () => {
    const onPageChange = vi.fn();
    // Controlled on page 9, but only 12 rows exist → 2 pages.
    const { result } = setup({ paginate: { page: 9, onPageChange } }, 12);
    expect(result.current.pageCount).toBe(2);
    // The clamp notifies the owner of the state rather than silently rendering nothing.
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("floors the page count at 1 when nothing matches — an empty state, not a blank grid", () => {
    const { result } = setup();
    act(() => result.current.setQuery("nothing-matches-this"));
    expect(result.current.rows).toHaveLength(0);
    expect(result.current.totalRows).toBe(0);
    expect(result.current.pageCount).toBe(1);
    expect(result.current.page).toBe(1);
  });

  it("never sets a page below 1", () => {
    const { result } = setup();
    act(() => result.current.setPage(-3));
    expect(result.current.page).toBe(1);
  });
});

describe("useTable — selection invariants", () => {
  it("keeps the selection when the page changes — a page is a window, not a scope", () => {
    const { result } = setup();
    act(() => result.current.toggleRow("1"));
    act(() => result.current.toggleRow("2"));
    expect(result.current.selection.size).toBe(2);

    act(() => result.current.setPage(2));
    // Both ids are now off-screen, and both are still selected: that is what selecting BY ID means.
    expect(result.current.selection.size).toBe(2);
    expect(result.current.rows.some((row) => row.id === "1")).toBe(false);
  });

  it("survives the pager after 'Select all N' — the regression the escalation existed for", () => {
    const { result } = setup();
    act(() => result.current.selectAll());
    const all = result.current.totalRows;
    expect(result.current.selection.size).toBe(all);

    // The old invariant 4 threw all 100 away on this click, which made the escalation above it
    // pointless: it selects ACROSS pages, and the next page turn was undoing it.
    act(() => result.current.setPage(2));
    expect(result.current.selection.size).toBe(all);
    expect(result.current.selectionState).toBe("all");
  });

  it("keeps the selection when the page SIZE changes, and still resets to page 1", () => {
    const { result } = setup();
    act(() => result.current.setPage(4));
    act(() => result.current.toggleRow("1"));

    act(() => result.current.setPageSize(25));
    // Re-cutting the same rows into bigger pages re-windows, it does not re-scope.
    expect(result.current.page).toBe(1);
    expect(result.current.selection.has("1")).toBe(true);
  });

  it("clears the selection when the filters are cleared", () => {
    const { result } = setup();
    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    act(() => result.current.toggleRow("1"));
    expect(result.current.selection.size).toBe(1);

    act(() => result.current.clearFilters());
    expect(result.current.selection.size).toBe(0);
  });

  it("clears the selection when a filter changes", () => {
    const { result } = setup();
    act(() => result.current.toggleRow("1"));
    act(() => result.current.setFilter("status", { kind: "facet", values: ["invited"] }));
    expect(result.current.selection.size).toBe(0);
  });

  it("keeps the selection when sorting", () => {
    const { result } = setup();
    act(() => result.current.toggleRow("1"));
    act(() => result.current.setSort({ key: "seats", dir: "asc" }));
    expect(result.current.selection.has("1")).toBe(true);
  });

  it("select-all on a page selects only that page, and reports `page`", () => {
    const { result } = setup();
    act(() => result.current.togglePage());
    expect(result.current.selection.size).toBe(10);
    expect(result.current.selectionState).toBe("page");
  });

  it("escalating to selectAll covers every FILTERED row and reports `all`", () => {
    const { result } = setup();
    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    const filtered = result.current.totalRows;
    act(() => result.current.selectAll());
    expect(result.current.selection.size).toBe(filtered);
    expect(result.current.selectionState).toBe("all");
  });

  it("toggling a page that is already fully selected deselects it", () => {
    const { result } = setup();
    act(() => result.current.togglePage());
    act(() => result.current.togglePage());
    expect(result.current.selection.size).toBe(0);
    expect(result.current.selectionState).toBe("none");
  });
});

describe("useTable — the mode binds the mutators", () => {
  // `selection` used to live on `<Table>`, which left the engine unable to tell a radio column from
  // a checkbox one: `<Table selection="single">` beside the caller's own `table.selectAll()`
  // type-checked, and put every id into a set the UI rendered as radios. A mode the state cannot
  // see is a mode the state can contradict.
  it("single holds at most one row, however you get there", () => {
    const { result } = setup({ selection: "single" });

    act(() => result.current.toggleRow("1"));
    act(() => result.current.toggleRow("2"));
    expect([...result.current.selection]).toEqual(["2"]);

    // The escalations belong to `multiple`; under `single` there is nothing to escalate to.
    act(() => result.current.selectAll());
    expect([...result.current.selection]).toEqual(["2"]);
    act(() => result.current.togglePage());
    expect([...result.current.selection]).toEqual(["2"]);
  });

  it("single un-ticks the row you tick twice", () => {
    const { result } = setup({ selection: "single" });
    act(() => result.current.toggleRow("1"));
    act(() => result.current.toggleRow("1"));
    expect(result.current.selection.size).toBe(0);
  });

  it("none means there is nothing to select — every mutator is inert", () => {
    const { result } = setup({ selection: "none" });
    act(() => result.current.toggleRow("1"));
    act(() => result.current.selectOnly("2"));
    act(() => result.current.togglePage());
    act(() => result.current.selectAll());
    expect(result.current.selection.size).toBe(0);
    // Without this a stray call left ids in a set the table renders no control for — a bulk action
    // could then receive rows the user was never shown a way to pick.
    expect(result.current.selectionState).toBe("none");
  });

  it("reports the mode back, so the view renders the column it implies", () => {
    expect(setup({ selection: "single" }).result.current.selectionMode).toBe("single");
    expect(setup().result.current.selectionMode).toBe("multiple");
  });
});

describe("useTable — sorting", () => {
  it("cycles asc → desc → none on repeated toggles", () => {
    const { result } = setup();
    act(() => result.current.toggleSort("name"));
    expect(result.current.sort).toEqual({ key: "name", dir: "asc" });
    act(() => result.current.toggleSort("name"));
    expect(result.current.sort).toEqual({ key: "name", dir: "desc" });
    act(() => result.current.toggleSort("name"));
    expect(result.current.sort).toBeNull();
  });

  it("switching column starts a fresh ascending sort", () => {
    const { result } = setup();
    act(() => result.current.toggleSort("name"));
    act(() => result.current.toggleSort("name"));
    act(() => result.current.toggleSort("seats"));
    expect(result.current.sort).toEqual({ key: "seats", dir: "asc" });
  });

  it("actually orders the visible rows", () => {
    const { result } = setup();
    act(() => result.current.setSort({ key: "name", dir: "desc" }));
    expect(result.current.rows[0]?.name).toBe("User 100");
  });
});

describe("useTable — filters + facets", () => {
  it("reports isFiltered only while something is narrowing", () => {
    const { result } = setup();
    expect(result.current.isFiltered).toBe(false);

    // An EMPTY facet selection is not a filter — it must not light up the chip row.
    act(() => result.current.setFilter("status", { kind: "facet", values: [] }));
    expect(result.current.isFiltered).toBe(false);

    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    expect(result.current.isFiltered).toBe(true);
  });

  it("exposes one removable chip per narrowing filter", () => {
    const { result } = setup();
    act(() => result.current.setFilter("status", { kind: "facet", values: ["active", "invited"] }));
    expect(result.current.activeFilters).toHaveLength(1);
    expect(result.current.activeFilters[0]?.label).toBe("Status");
    expect(result.current.activeFilters[0]?.display).toBe("active, invited");

    act(() => result.current.activeFilters[0]!.clear());
    expect(result.current.activeFilters).toHaveLength(0);
  });

  it("derives facet counts from the rows", () => {
    const { result } = setup();
    const counts = result.current.facetCounts("status");
    expect(counts.get("active")).toBe(34);
    expect(counts.get("invited")).toBe(33);
    expect(counts.get("archived")).toBe(33);
  });

  it("clearFilters drops filters AND the query, and resets the page", () => {
    const { result } = setup();
    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    act(() => result.current.setQuery("User"));
    act(() => result.current.setPage(2));

    act(() => result.current.clearFilters());
    expect(result.current.isFiltered).toBe(false);
    expect(result.current.query).toBe("");
    expect(result.current.page).toBe(1);
    expect(result.current.totalRows).toBe(100);
  });

  it("applies a number range filter", () => {
    const { result } = setup();
    act(() => result.current.setFilter("seats", { kind: "number", min: 6 }));
    expect(result.current.filteredRows.every((r) => r.seats >= 6)).toBe(true);
  });

  it("seeds from defaultFilters", () => {
    const { result } = setup({ defaultFilters: { status: { kind: "facet", values: ["active"] } } });
    expect(result.current.isFiltered).toBe(true);
    expect(result.current.filteredRows.every((r) => r.status === "active")).toBe(true);
  });
});

/* The channel that lets a server-side table hear a filter move. Before it, `onSortChange` and
 * `onPageChange` emitted intent and filters did not — so `manual` mode's only way to notice one
 * was to watch `table.filters` from an effect. */
describe("useTable — filters emit like sort and page", () => {
  it("emits the WHOLE next object, not the key that moved", () => {
    const onFiltersChange = vi.fn();
    const { result } = setup({ onFiltersChange });

    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ status: { kind: "facet", values: ["active"] } });

    act(() => result.current.setFilter("seats", { kind: "number", min: 6 }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      status: { kind: "facet", values: ["active"] },
      seats: { kind: "number", min: 6 },
    });

    // Removing a key emits the remainder — a request is built from what is left, not from the delta.
    act(() => result.current.setFilter("status", null));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ seats: { kind: "number", min: 6 } });
  });

  it("clearFilters emits {} — but only when something was set", () => {
    const onFiltersChange = vi.fn();
    const { result } = setup({ onFiltersChange });

    // Nothing to clear: a wasted emit here is a wasted request under `manual`.
    act(() => result.current.clearFilters());
    expect(onFiltersChange).not.toHaveBeenCalled();

    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    onFiltersChange.mockClear();
    act(() => result.current.clearFilters());
    expect(onFiltersChange).toHaveBeenCalledWith({});
  });

  it("controlled — emits intent instead of moving its own state", () => {
    const onFiltersChange = vi.fn();
    const { result } = setup({
      filters: { status: { kind: "facet", values: ["invited"] } },
      onFiltersChange,
    });

    act(() => result.current.setFilter("status", { kind: "facet", values: ["archived"] }));
    expect(onFiltersChange).toHaveBeenCalledWith({ status: { kind: "facet", values: ["archived"] } });
    // The caller owns it — the hook did NOT move it itself.
    expect(result.current.filters).toEqual({ status: { kind: "facet", values: ["invited"] } });
    expect(result.current.filteredRows.every((r) => r.status === "invited")).toBe(true);
  });

  it("still resets the page and clears the selection — emitting is not applying", () => {
    const onFiltersChange = vi.fn();
    const { result } = setup({ filters: {}, onFiltersChange });

    act(() => result.current.setPage(5));
    act(() => result.current.togglePage());
    expect(result.current.selection.size).toBe(10);

    act(() => result.current.setFilter("status", { kind: "facet", values: ["active"] }));
    expect(result.current.page).toBe(1);
    expect(result.current.selection.size).toBe(0);
  });
});

describe("useTable — manual (server-side) mode", () => {
  it("applies nothing — rows out are rows in", () => {
    const rows = makeUsers(10);
    const { result } = renderHook(() =>
      useTable<User, "name" | "status" | "seats">({
        rows,
        columns: COLUMNS,
        getRowId: (r) => r.id,
        manual: true,
        paginate: { rowCount: 240, defaultPageSize: 10 },
      })
    );
    act(() => result.current.setSort({ key: "name", dir: "desc" }));
    // Still the caller's order — the server sorts, not us.
    expect(result.current.rows).toEqual(rows);
    expect(result.current.totalRows).toBe(240);
    expect(result.current.pageCount).toBe(24);
  });

  it("emits intent instead of mutating controlled state", () => {
    const onSortChange = vi.fn();
    const onPageChange = vi.fn();
    const { result } = renderHook(() =>
      useTable<User, "name" | "status" | "seats">({
        rows: makeUsers(10),
        columns: COLUMNS,
        getRowId: (r) => r.id,
        manual: true,
        sort: { key: "name", dir: "asc" },
        paginate: { rowCount: 240, page: 3, onPageChange },
        onSortChange,
      })
    );

    act(() => result.current.setSort({ key: "seats", dir: "desc" }));
    expect(onSortChange).toHaveBeenCalledWith({ key: "seats", dir: "desc" });
    // Controlled — the hook did NOT move it itself.
    expect(result.current.sort).toEqual({ key: "name", dir: "asc" });

    act(() => result.current.setPage(4));
    expect(onPageChange).toHaveBeenCalledWith(4);
    expect(result.current.page).toBe(3);
  });

  it("a fully-ticked page reports `page`, not `all` — 10 of 240 is not everything", () => {
    const { result } = renderHook(() =>
      useTable<User, "name" | "status" | "seats">({
        rows: makeUsers(10),
        columns: COLUMNS,
        getRowId: (r) => r.id,
        manual: true,
        selection: "multiple",
        paginate: { rowCount: 240, defaultPageSize: 10 },
      })
    );

    act(() => result.current.togglePage());
    expect(result.current.selection.size).toBe(10);
    // `filteredRows` is the page the server sent, so `allIds` is satisfied — the total is what
    // stops it claiming "all". The view then reads `manual` and withholds "Select all 240", which
    // it has no ids to fulfil.
    expect(result.current.selectionState).toBe("page");
    expect(result.current.manual).toBe(true);
  });
});

describe("useTable — expansion", () => {
  interface Dept {
    id: string;
    name: string;
    children?: Dept[];
  }
  const DEPTS: Dept[] = [
    { id: "eng", name: "Engineering", children: [{ id: "eng-web", name: "Web", children: [{ id: "eng-web-a", name: "Team A" }] }] },
    { id: "ops", name: "Operations" },
  ];
  const DEPT_COLUMNS: TableColumns<Dept, "name"> = [{ key: "name", header: "Name" }];

  const deptHook = () =>
    renderHook(() =>
      useTable<Dept, "name">({
        rows: DEPTS,
        columns: DEPT_COLUMNS,
        getRowId: (r) => r.id,
        paginate: false,
        selection: "multiple",
        expansion: (row) => (row.children?.length ? { children: row.children } : null),
      })
    );

  it("hides children until the parent is expanded", () => {
    const { result } = deptHook();
    expect(result.current.rows.map((r) => r.id)).toEqual(["eng", "ops"]);

    act(() => result.current.toggleExpanded("eng"));
    expect(result.current.rows.map((r) => r.id)).toEqual(["eng", "eng-web", "ops"]);
  });

  it("reports depth so the renderer never needs a `level` field on the data", () => {
    const { result } = deptHook();
    act(() => result.current.expandAll());
    expect(result.current.rowDepth.get("eng")).toBe(0);
    expect(result.current.rowDepth.get("eng-web")).toBe(1);
    expect(result.current.rowDepth.get("eng-web-a")).toBe(2);
  });

  it("collapseAll closes every branch", () => {
    const { result } = deptHook();
    act(() => result.current.expandAll());
    act(() => result.current.collapseAll());
    expect(result.current.rows.map((r) => r.id)).toEqual(["eng", "ops"]);
  });
});

describe("useTable — column visibility", () => {
  it("starts a defaultHidden column hidden and toggles it back", () => {
    const columns: TableColumns<User, "name" | "status"> = [
      { key: "name", header: "Name" },
      { key: "status", header: "Status", defaultHidden: true },
    ];
    const { result } = renderHook(() => useTable<User, "name" | "status">({ rows: makeUsers(3), columns, getRowId: (r) => r.id }));
    expect(result.current.columnVisibility.status).toBe(false);

    act(() => result.current.toggleColumn("status"));
    expect(result.current.columnVisibility.status).toBe(true);
  });

  it("survives a page change", () => {
    const { result } = setup();
    act(() => result.current.setColumnVisible("seats", false));
    act(() => result.current.setPage(2));
    expect(result.current.columnVisibility.seats).toBe(false);
  });
});

/** Sorted copy of a selection — `toSorted` needs ES2023 and this project targets ES2021, and the
 *  spread already copies, so `sort` mutates nothing. Same pattern as toolbar.tsx. */
// eslint-disable-next-line unicorn/no-array-sort
const sortedIds = (ids: ReadonlySet<string>) => [...ids].sort((a, b) => a.localeCompare(b));

describe("useTable — selection agrees with itself and with the UI", () => {
  interface Dept {
    id: string;
    name: string;
    archived?: boolean;
    children?: Dept[];
  }
  const TREE: Dept[] = [
    { id: "eng", name: "Engineering", children: [{ id: "eng-web", name: "Web" }] },
    { id: "ops", name: "Operations" },
  ];
  const COLS: TableColumns<Dept, "name"> = [{ key: "name", header: "Name" }];

  const treeHook = () =>
    renderHook(() =>
      useTable<Dept, "name">({
        rows: TREE,
        columns: COLS,
        getRowId: (r) => r.id,
        paginate: false,
        selection: "multiple",
        expansion: (row) => (row.children?.length ? { children: row.children } : null),
      })
    );

  it("select-all-on-page does NOT reach into expanded children", () => {
    // table.md states this as a design guarantee — "selecting a parent does not select its
    // children" — because "delete these 3 rows" must not silently mean 3 + 47 descendants.
    // The header checkbox violated it: `pageIds` came from the flattened expanded model.
    const { result } = treeHook();
    act(() => result.current.toggleExpanded("eng"));
    expect(result.current.rows.map((r) => r.id)).toEqual(["eng", "eng-web", "ops"]); // child IS on screen

    act(() => result.current.togglePage());
    expect(sortedIds(result.current.selection)).toEqual(["eng", "ops"]);
  });

  it("'select all' and the header checkbox agree on what 'all' means", () => {
    // They read different populations, so after `selectAll` the state said "all" while an
    // expanded child rendered unchecked beneath a checked header.
    const { result } = treeHook();
    act(() => result.current.toggleExpanded("eng"));
    act(() => result.current.selectAll());
    expect(result.current.selectionState).toBe("all");

    act(() => result.current.togglePage()); // every page id is selected → this clears
    expect(result.current.selectionState).toBe("none");
  });

  it("never selects a row the caller marked disabled", () => {
    // The per-row checkbox already rendered disabled, but select-all added the id anyway and
    // handed it to bulkActions[].onClick — so a Delete could remove rows shown as untouchable.
    const ROWS: Dept[] = [
      { id: "a", name: "Alpha" },
      { id: "b", name: "Beta", archived: true },
      { id: "c", name: "Gamma" },
    ];
    const { result } = renderHook(() =>
      useTable<Dept, "name">({
        rows: ROWS,
        columns: COLS,
        getRowId: (r) => r.id,
        paginate: false,
        selection: "multiple",
        disabledRows: (r) => r.archived === true,
      })
    );

    act(() => result.current.togglePage());
    expect(sortedIds(result.current.selection)).toEqual(["a", "c"]);

    act(() => result.current.clearSelection());
    act(() => result.current.selectAll());
    expect(sortedIds(result.current.selection)).toEqual(["a", "c"]);
  });
});

describe("useTable — dateRange includes its own end day", () => {
  interface Ev {
    id: string;
    at: string;
  }
  const COLS: TableColumns<Ev, "at"> = [{ key: "at", header: "At", filter: { kind: "dateRange" } }];
  // A Date-valued cell serialises with a time part; `<input type="date">` does not. Comparing the
  // two lexically made `to` exclusive, so picking Jan 1-5 returned Jan 1-4.
  const ROWS: Ev[] = [
    { id: "1", at: "2024-01-01T00:00:00.000Z" },
    { id: "2", at: "2024-01-05T09:30:00.000Z" },
    { id: "3", at: "2024-01-06T00:00:00.000Z" },
  ];

  it("keeps a row that falls on the `to` date", () => {
    const { result } = renderHook(() => useTable<Ev, "at">({ rows: ROWS, columns: COLS, getRowId: (r) => r.id, paginate: false }));
    act(() => result.current.setFilter("at", { kind: "dateRange", from: "2024-01-01", to: "2024-01-05" }));
    expect(result.current.rows.map((r) => r.id)).toEqual(["1", "2"]);
  });

  it("still excludes a row past the `to` date", () => {
    const { result } = renderHook(() => useTable<Ev, "at">({ rows: ROWS, columns: COLS, getRowId: (r) => r.id, paginate: false }));
    act(() => result.current.setFilter("at", { kind: "dateRange", from: "2024-01-01", to: "2024-01-05" }));
    expect(result.current.rows.map((r) => r.id)).not.toContain("3");
  });
});

/* `searchDebounce` splits one value into two: what the input shows and what the engine applies.
 * Every assertion here is about the GAP between them, because that gap is the whole feature — and
 * because the failure mode of getting it wrong is a search box that drops characters. */
describe("useTable — searchDebounce", () => {
  it("keeps `query` live while `appliedQuery` and the rows lag", () => {
    vi.useFakeTimers();
    const { result } = setup({ searchDebounce: 300 });

    act(() => result.current.setQuery("User 007"));
    // The input's value moved on the keystroke. Anything less and a controlled table loses letters.
    expect(result.current.query).toBe("User 007");
    // The engine has not: still the full set, still the un-narrowed total.
    expect(result.current.appliedQuery).toBe("");
    expect(result.current.totalRows).toBe(100);
    expect(result.current.isFiltered).toBe(false);

    act(() => vi.advanceTimersByTime(300));
    expect(result.current.appliedQuery).toBe("User 007");
    expect(result.current.totalRows).toBe(1);
    expect(result.current.isFiltered).toBe(true);
    vi.useRealTimers();
  });

  it("collapses a burst of keystrokes into ONE applied query", () => {
    vi.useFakeTimers();
    const onQueryChange = vi.fn();
    const { result } = setup({ searchDebounce: 300, onQueryChange });

    // Six keystrokes, none of them 300ms apart — the timer re-arms every time.
    for (const next of ["U", "Us", "Use", "User", "User ", "User 0"]) {
      act(() => result.current.setQuery(next));
      act(() => vi.advanceTimersByTime(50));
    }
    // The caller heard every keystroke (it may own the input's value), but nothing was applied yet.
    expect(onQueryChange).toHaveBeenCalledTimes(6);
    expect(result.current.appliedQuery).toBe("");

    act(() => vi.advanceTimersByTime(300));
    // ONE applied value, and it is the last one typed — not an intermediate prefix.
    expect(result.current.appliedQuery).toBe("User 0");
    vi.useRealTimers();
  });

  it("applies an EMPTY query with no delay — clearing must not feel dead", () => {
    vi.useFakeTimers();
    const { result } = setup({ searchDebounce: 300 });
    act(() => result.current.setQuery("User 007"));
    act(() => vi.advanceTimersByTime(300));
    expect(result.current.totalRows).toBe(1);

    // ⌫ back to empty (or a Clear button): the full set is back on the same tick.
    act(() => result.current.setQuery(""));
    expect(result.current.appliedQuery).toBe("");
    expect(result.current.totalRows).toBe(100);
    vi.useRealTimers();
  });

  it("resets the page on the APPLIED edge, not the keystroke", () => {
    vi.useFakeTimers();
    const onPageChange = vi.fn();
    const { result } = setup({ searchDebounce: 300, paginate: { defaultPageSize: 10, onPageChange } });
    act(() => result.current.setPage(5));
    onPageChange.mockClear();

    act(() => result.current.setQuery("User"));
    // Still on page 5 of the un-narrowed set — the rows have not moved, so neither has the page.
    // Under `manual` this is the difference between one round-trip per search and two.
    expect(result.current.page).toBe(5);
    expect(onPageChange).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(300));
    expect(result.current.page).toBe(1);
    expect(onPageChange).toHaveBeenCalledWith(1);
    vi.useRealTimers();
  });

  it("is fully synchronous at the default — no debounce means no extra render", () => {
    const { result } = setup();
    act(() => result.current.setQuery("User 007"));
    // No timers advanced, no `await`: `appliedQuery` IS `query` when the delay is 0, so an
    // un-debounced table can never sit one render behind its own input.
    expect(result.current.appliedQuery).toBe("User 007");
    expect(result.current.totalRows).toBe(1);
    expect(result.current.page).toBe(1);
  });

  it("does not emit a page reset when the query moves while already on page 1", () => {
    const onPageChange = vi.fn();
    const { result } = setup({ paginate: { defaultPageSize: 10, onPageChange } });
    act(() => result.current.setQuery("User"));
    // Page 1 → page 1 is not a page change, and under `manual` an unconditional emit is a wasted
    // request on every keystroke of every search.
    expect(onPageChange).not.toHaveBeenCalled();
    expect(result.current.page).toBe(1);
  });
});
