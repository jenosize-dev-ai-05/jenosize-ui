import { renderHook } from "@testing-library/react";
import { describe, it, expect } from "vitest";

import { cellContent } from "./cells";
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

describe("cellContent — a raw Date renders deterministically", () => {
  it("renders the same string in every timezone and locale", () => {
    // `toLocaleDateString()` reads the runtime's zone and locale, so one instant became "1/5/2024"
    // in a UTC container and "1/4/2024" in New York: a hydration mismatch on a text node, plus a
    // wrong day for the user. Asserting the pure formatter rather than a render, because the
    // divergence is in the environment, not the DOM.
    const instant = new Date("2024-01-05T02:00:00Z");
    const column = { key: "when", header: "When" } as const;
    expect(cellContent(column, { when: instant })).toBe("2024-01-05");
  });

  it("agrees with what `dateRange` filters on", () => {
    // The filter compares `asText(value).slice(0, 10)` — the UTC ISO day. A locale-formatted cell
    // could show the day either side of it, so filtering to Jan 5 could surface a row reading
    // "1/4/2024". Same instant, same string, one source of truth.
    const instant = new Date("2024-01-05T02:00:00Z");
    const column = { key: "when", header: "When" } as const;
    expect(cellContent(column, { when: instant })).toBe(instant.toISOString().slice(0, 10));
  });

  it("still defers to an explicit `cell`", () => {
    // Locale and zone are the app's to know; a caller who wants them supplies `cell`.
    const column = { key: "when", header: "When", cell: (row: { when: Date }) => `on ${row.when.getUTCFullYear()}` } as const;
    expect(cellContent(column, { when: new Date("2024-01-05T02:00:00Z") })).toBe("on 2024");
  });
});
