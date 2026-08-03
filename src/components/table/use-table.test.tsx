import { renderHook } from "@testing-library/react";
import { describe, it, expect } from "vitest";

import { useTable } from "./use-table";

/* `use-table.ts` had no test file of its own — every assertion about it went through `<Table>`,
 * which cannot observe how many times an accessor runs. */

interface Cell {
  id: string;
  [key: string]: string;
}

/** 100 rows × 10 columns, each cell `row<i>col<c>`, with a counter on every accessor. */
function grid() {
  const counter = { calls: 0 };
  const rows: Cell[] = Array.from({ length: 100 }, (_, i) => {
    const row: Cell = { id: String(i) };
    for (let c = 0; c < 10; c++) row[`c${c}`] = `row${i}col${c}`;
    return row;
  });
  const columns = Array.from({ length: 10 }, (_, c) => ({
    key: `c${c}`,
    header: `C${c}`,
    value: (row: Cell) => {
      counter.calls++;
      return row[`c${c}`] ?? "";
    },
  }));
  return { rows, columns, counter };
}

describe("useTable — the global filter reads one column per call", () => {
  it("costs O(rows × columns), not O(rows × columns²)", () => {
    // `globalFilterFn` ignored the `columnId` it was handed and re-swept every leaf column. TanStack
    // invokes it once per (row, globally-filterable column), so each call redid the whole sweep:
    // 100 rows × 10 columns cost 10,010 accessor calls instead of 1,010 — and it grows with the
    // column count, undebounced, on every keystroke of the search box.
    const { rows, columns, counter } = grid();
    renderHook(() => useTable<Cell>({ rows, columns, getRowId: (r) => r.id, defaultQuery: "zzzznomatch" }));

    // One read per (row, column) plus a small constant for faceting/sorting setup.
    expect(counter.calls).toBeLessThanOrEqual(rows.length * columns.length + 100);
  });

  it("still matches text in ANY column", () => {
    // The searched SET must be unchanged: every leaf column registers an accessor and none opts out
    // of global filtering, so the union of the per-column calls is the set the old sweep walked.
    const { rows, columns } = grid();
    const last = renderHook(() => useTable<Cell>({ rows, columns, getRowId: (r) => r.id, defaultQuery: "row7col9" }));
    expect(last.result.current.rows.map((r) => r.id)).toEqual(["7"]);

    const first = renderHook(() => useTable<Cell>({ rows, columns, getRowId: (r) => r.id, defaultQuery: "row42col0" }));
    expect(first.result.current.rows.map((r) => r.id)).toEqual(["42"]);
  });

  it("returns every row for an empty query", () => {
    const { rows, columns } = grid();
    const { result } = renderHook(() => useTable<Cell>({ rows, columns, getRowId: (r) => r.id }));
    expect(result.current.totalRows).toBe(100);
  });
});
