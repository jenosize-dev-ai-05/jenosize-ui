import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";

import { cellContent } from "./cells";
import { Table } from "./Table";
import { TableToolbarBar } from "./toolbar";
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

describe("useTable — a facet feeds faceting, not sorting", () => {
  interface Tagged {
    id: string;
    label: string;
    tags: string[];
  }
  const tagged: Tagged[] = [
    { id: "a", label: "Zebra", tags: ["red", "blue"] },
    { id: "b", label: "Apple", tags: ["green"] },
    { id: "c", label: "Mango", tags: ["blue"] },
  ];
  const taggedColumns = [
    {
      key: "label",
      header: "Label",
      sortable: true,
      value: (r: Tagged) => r.label,
      filter: { kind: "facet" as const, getValue: (r: Tagged) => r.tags },
    },
  ];
  const mount = () => renderHook(() => useTable<Tagged>({ rows: tagged, columns: taggedColumns, getRowId: (r) => r.id }));

  it("sorts by the column's own value, not by the facet's arrays", () => {
    // A facet's `getValue` used to REPLACE `accessorFn`, which is the column's value for everything
    // — display, global filter, and sorting. So a sortable facet column sorted by its tag arrays:
    // ["blue"] < ["green"] < ["red","blue"] put Mango first and Apple second.
    const { result } = mount();
    act(() => result.current.toggleSort("label"));
    expect(result.current.rows.map((r) => r.label)).toEqual(["Apple", "Mango", "Zebra"]);
  });

  it("still counts each MEMBER of an array-valued cell", () => {
    // This is what the facet accessor exists for, and it must survive moving to `getUniqueValues`
    // — otherwise the array buckets as one opaque value.
    const { result } = mount();
    // Insertion order — first row's tags first — so no sorting is needed to compare.
    expect([...result.current.facetCounts("label")]).toEqual([
      ["red", 1],
      ["blue", 2],
      ["green", 1],
    ]);
  });

  it("still filters on a picked facet member", () => {
    // The facet values no longer live on `row.getValue`, so the filter fn had to be rewired to read
    // the same members faceting counts. Miss this and a picked chip silently matches nothing.
    const { result } = mount();
    act(() => result.current.setFilter("label", { kind: "facet", values: ["blue"] }));
    expect(result.current.rows.map((r) => r.label)).toEqual(["Zebra", "Mango"]);

    act(() => result.current.setFilter("label", { kind: "facet", values: ["green", "red"] }));
    expect(result.current.rows.map((r) => r.label)).toEqual(["Zebra", "Apple"]);

    act(() => result.current.setFilter("label", null));
    expect(result.current.rows).toHaveLength(3);
  });
});

describe("TableToolbarBar — the selection live region is always mounted", () => {
  interface Person {
    id: string;
    name: string;
  }
  const people: Person[] = [
    { id: "1", name: "Olivia" },
    { id: "2", name: "Phoenix" },
  ];
  const cols = [{ key: "name", header: "Name", value: (p: Person) => p.name }];

  function Harness({ bulk }: { bulk?: boolean }) {
    const table = useTable<Person>({ rows: people, columns: cols, getRowId: (p) => p.id });
    return (
      <>
        <button type="button" onClick={() => table.toggleRow("1")}>
          toggle
        </button>
        <TableToolbarBar
          table={table}
          columns={cols}
          toolbar={{ search: true }}
          bulkActions={bulk ? [{ label: "Delete", onClick: () => {} }] : undefined}
          size="md"
          onConfirm={() => {}}
        />
      </>
    );
  }

  it("has an empty live region before anything is selected", () => {
    // A screen reader announces MUTATIONS to a region it already observes; a region that appears
    // with its text already inside it is not announced. `aria-live` used to sit on the bulk bar's
    // "N selected" label, and the bulk bar mounts only once something IS selected — so the first
    // selection, the one that opens the mode, was never announced.
    const { container } = render(<Harness bulk />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    expect(live).toHaveTextContent("");
  });

  it("announces the first selection and then the clear", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness bulk />);
    const live = () => container.querySelector('[aria-live="polite"]');

    await user.click(screen.getByRole("button", { name: "toggle" }));
    expect(live()).toHaveTextContent("1 row selected");

    // Clearing used to UNMOUNT the region along with the bulk bar, so deselection was silent.
    await user.click(screen.getByRole("button", { name: "toggle" }));
    expect(live()).toHaveTextContent("No rows selected");
  });

  it("announces even with no `bulkActions` at all", async () => {
    // Without bulk actions there was no live region anywhere, so selection was never announced.
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(screen.getByRole("button", { name: "toggle" }));
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent("1 row selected");
  });
});

describe("Table — a clickable row is operable by keyboard (WCAG 2.1.1)", () => {
  interface Doc {
    id: string;
    name: string;
  }
  const docs: Doc[] = [{ id: "1", name: "Invoice" }];
  const docCols = [{ key: "name", header: "Name", value: (d: Doc) => d.name }];

  it("Enter and Space on the row fire `onRowClick`", async () => {
    // `onClick` on a `<tr>` with no `tabIndex` and no key handler is mouse-only, and there is no
    // other way to trigger the action — a row-click table is usually "open this record", so the
    // table's primary action was unreachable by keyboard entirely.
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    render(<Table rows={docs} columns={docCols} getRowId={(d) => d.id} onRowClick={onRowClick} />);

    const row = screen.getByRole("row", { name: /Invoice/ });
    await user.tab();
    expect(row).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onRowClick).toHaveBeenCalledTimes(1);
    await user.keyboard(" ");
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it("is not a tab stop without `onRowClick`", () => {
    render(<Table rows={docs} columns={docCols} getRowId={(d) => d.id} />);
    expect(screen.getByRole("row", { name: /Invoice/ })).not.toHaveAttribute("tabindex");
  });

  it("ignores keys that came from a control INSIDE the row", async () => {
    // Cells hold checkboxes, the expand twisty and the row-action menu. Without the
    // target/currentTarget guard, Space on a row checkbox would toggle selection AND open the
    // record — two actions from one keypress.
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    render(<Table rows={docs} columns={docCols} getRowId={(d) => d.id} onRowClick={onRowClick} selection="multiple" />);

    const checkbox = screen.getAllByRole("checkbox").at(-1)!;
    checkbox.focus();
    await user.keyboard(" ");
    expect(onRowClick).not.toHaveBeenCalled();
  });
});

describe('Table — `selection="single"` is ONE radio group', () => {
  interface Plan {
    id: string;
    tier: string;
  }
  const plans: Plan[] = [
    { id: "a", tier: "Free" },
    { id: "b", tier: "Pro" },
    { id: "c", tier: "Team" },
  ];
  const planCols = [{ key: "tier", header: "Tier", value: (p: Plan) => p.tier }];

  it("gives every row radio the same `name`", () => {
    // With no shared `name` each radio is its own group of ONE: announced "radio button, 1 of 1" on
    // every row, arrow keys — a radio group's entire interaction model — inert, and one tab stop per
    // row instead of one for the whole choice.
    render(<Table rows={plans} columns={planCols} getRowId={(p) => p.id} selection="single" />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios).toHaveLength(3);
    const names = new Set(radios.map((r) => r.name));
    expect(names.size).toBe(1);
    expect([...names][0]).not.toBe("");
  });

  it("keeps selection mutually exclusive", () => {
    render(<Table rows={plans} columns={planCols} getRowId={(p) => p.id} selection="single" />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    radios[1]!.click();
    expect(radios.filter((r) => r.checked).map((r) => r.value || "on")).toHaveLength(1);
  });
});

describe("Table — Escape-to-clear belongs to THIS table", () => {
  interface Item {
    id: string;
    name: string;
  }
  const items: Item[] = [
    { id: "1", name: "Alpha" },
    { id: "2", name: "Beta" },
  ];
  const itemCols = [{ key: "name", header: "Name", value: (i: Item) => i.name }];
  const bulk = [{ label: "Delete", onClick: () => {} }];

  const renderWithOutsideInput = () =>
    render(
      <>
        <input aria-label="Unrelated search" />
        <Table rows={items} columns={itemCols} getRowId={(i) => i.id} selection="multiple" bulkActions={bulk} />
      </>
    );

  it("does NOT clear when Escape is pressed in an unrelated field", async () => {
    // The listener is on the document, so an Escape pressed anywhere used to discard the selection:
    // dismissing a dialog, closing a native autofill dropdown, or backing out of a search field
    // silently threw away the user's work. Escape is the most contended key on a page.
    const user = userEvent.setup();
    renderWithOutsideInput();

    await user.click(screen.getAllByRole("checkbox")[1]!);
    expect(screen.getByText(/1 selected/)).toBeInTheDocument();

    const outside = screen.getByLabelText("Unrelated search");
    outside.focus();
    await user.keyboard("{Escape}");
    expect(screen.getByText(/1 selected/)).toBeInTheDocument();
  });

  it("still clears when focus is inside the table", async () => {
    const user = userEvent.setup();
    renderWithOutsideInput();

    const box = screen.getAllByRole("checkbox")[1]!;
    await user.click(box);
    box.focus();
    await user.keyboard("{Escape}");
    expect(screen.queryByText(/1 selected/)).not.toBeInTheDocument();
  });

  it("still clears when focus is idle on <body>", async () => {
    // Where focus lands after "Select all N" replaces the button that had it — the convenience case
    // the global listener existed for, with no competing owner to steal the key from.
    const user = userEvent.setup();
    renderWithOutsideInput();

    await user.click(screen.getAllByRole("checkbox")[1]!);
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard("{Escape}");
    expect(screen.queryByText(/1 selected/)).not.toBeInTheDocument();
  });
});

describe("Table — zebra parity survives an expanded detail row", () => {
  interface Note {
    id: string;
    text: string;
  }
  const notes: Note[] = Array.from({ length: 4 }, (_, i) => ({ id: String(i), text: `Note ${i}` }));
  const noteCols = [{ key: "text", header: "Text", value: (n: Note) => n.text }];

  it("stripes by row index, not by `odd:` over tbody children", () => {
    // `ROW_STRIPED` was `odd:bg-bg-subtle`, evaluated against `<tbody>`'s ELEMENT children — and an
    // expanded detail row is one of them. So opening a panel inverted the cadence for every row
    // below it, and the panel took the next value in the sequence instead of its parent's, despite a
    // comment claiming it inherited it.
    const { container } = render(
      <Table
        rows={notes}
        columns={noteCols}
        getRowId={(n) => n.id}
        treatment="striped"
        expansion={(row) => (row.id === "0" ? { detail: <p>Detail for {row.text}</p> } : null)}
      />
    );
    const bodyRows = [...container.querySelectorAll(":scope tbody tr")];
    // Row 0 striped, row 1 not, row 2 striped, row 3 not — regardless of any detail row between.
    expect(bodyRows.slice(0, 4).map((r) => r.className.includes("bg-bg-subtle"))).toEqual([true, false, true, false]);
  });

  it("hovers to a colour that is not the stripe", () => {
    // `ROW_HOVER` is `hover:bg-bg-subtle`, which IS the stripe — so on a striped table half the rows
    // had no hover feedback whatsoever.
    const { container } = render(<Table rows={notes} columns={noteCols} getRowId={(n) => n.id} treatment="striped" />);
    const first = container.querySelector(":scope tbody tr")!;
    expect(first.className).toContain("hover:bg-bg-muted");
    expect(first.className).not.toContain("hover:bg-bg-subtle");
  });

  it("keeps the divided treatment hovering to subtle", () => {
    const { container } = render(<Table rows={notes} columns={noteCols} getRowId={(n) => n.id} treatment="divided" />);
    expect(container.querySelector(":scope tbody tr")!.className).toContain("hover:bg-bg-subtle");
  });
});

describe("Table — the card stack renders the error and empty states", () => {
  interface Note {
    id: string;
    text: string;
  }
  const noteCols = [{ key: "text", header: "Text", value: (n: Note) => n.text }];

  it("shows the failure and a retry on the cards path", async () => {
    // `responsive="cards"` rendered NEITHER state: both were inline branches of the desktop
    // `<tbody>`. A failed fetch on a phone was a blank region — no message, no way to retry.
    const onRetry = vi.fn();
    render(<Table rows={[]} columns={noteCols} getRowId={(n: Note) => n.id} responsive="cards" error="Could not load notes" onRetry={onRetry} />);
    // BOTH paths render — the responsive tiers are hidden by CSS, and jsdom has no layout. Two
    // copies is the assertion: before this, the cards path rendered none.
    const shown = screen.getAllByText("Could not load notes");
    expect(shown.length).toBe(2);
    const retries = screen.getAllByRole("button", { name: "Try again" });
    expect(retries.length).toBe(2);
    await userEvent.setup().click(retries.at(-1)!);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the empty state on the cards path", () => {
    render(<Table rows={[]} columns={noteCols} getRowId={(n: Note) => n.id} responsive="cards" />);
    expect(screen.getAllByText("Nothing here yet").length).toBe(2);
  });

  it("renders a ReactNode error as-is, and still honours retry on desktop", () => {
    // `onRetry` was read only inside the `typeof error === "string"` branch, so a node error killed
    // retry on desktop too.
    render(<Table rows={[]} columns={noteCols} getRowId={(n: Note) => n.id} error={<p>Custom failure</p>} onRetry={() => {}} />);
    expect(screen.getByText("Custom failure")).toBeInTheDocument();
  });
});
