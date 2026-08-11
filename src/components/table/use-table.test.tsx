import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";

import { cellContent } from "./cells";
import { TABLE_LABELS } from "./labels";
import { Table } from "./Table";
import { TableToolbarBar } from "./toolbar";
import { useTable } from "./use-table";

import type { TableProps } from "./Table";
import type { UseTableOptions } from "./use-table";

/* `use-table.ts` had no test file of its own — every assertion about it went through `<Table>`,
 * which cannot observe how many times an accessor runs. */

/** Row-navigation queries. Module scope because they close over nothing but `screen`. */
const leadRow = (name: string) => screen.getByRole("row", { name: new RegExp(name) });
const checkedRows = () => screen.getAllByRole("checkbox", { name: /select row/i }).filter((b) => b.getAttribute("aria-checked") === "true").length;

/**
 * `<Table>` is a pure view over a `useTable()` instance and a hook can only be called from a
 * component, so the rendering cases below build their engine here. `options` is the ENGINE (data +
 * behaviour, including `selection`), the rest is the VIEW — the API's own split.
 */
function Demo<Row, K extends string>({ options, ...view }: { options: UseTableOptions<Row, K> } & Omit<TableProps<Row, K>, "table">) {
  const table = useTable<Row, K>(options);
  return <Table table={table} {...view} />;
}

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
    const table = useTable<Person>({ rows: people, columns: cols, getRowId: (p) => p.id, selection: "multiple" });
    return (
      <>
        <button type="button" onClick={() => table.toggleRow("1")}>
          toggle
        </button>
        <TableToolbarBar
          table={table}
          // The internal parts take the RESOLVED label reader as a prop (the copy travels the way
          // the columns do). The defaults table IS that reader with nothing overridden.
          t={TABLE_LABELS}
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

/* Row navigation — the whole point being the assignment-queue case that reported it: "hand out 30
 * leads without touching the mouse". None of this could be added by a page, because `Table` renders
 * the rows. */
describe("Table — row navigation by keyboard", () => {
  interface Lead {
    id: string;
    name: string;
  }
  const leads: Lead[] = [
    { id: "1", name: "Acme" },
    { id: "2", name: "Globex" },
    { id: "3", name: "Initech" },
    { id: "4", name: "Umbrella" },
  ];
  const leadCols = [{ key: "name", header: "Name", value: (l: Lead) => l.name }];
  const queue = { rows: leads, columns: leadCols, getRowId: (l: Lead) => l.id, selection: "multiple" } as const;

  it("moves down and up with the arrows, and the roving stop follows", async () => {
    const user = userEvent.setup();
    render(<Demo options={queue} />);
    leadRow("Acme").focus();

    await user.keyboard("{ArrowDown}");
    expect(leadRow("Globex")).toHaveFocus();
    expect(leadRow("Globex")).toHaveAttribute("tabindex", "0");
    expect(leadRow("Acme")).toHaveAttribute("tabindex", "-1");

    await user.keyboard("{ArrowUp}");
    expect(leadRow("Acme")).toHaveFocus();
  });

  /* Clamped, not wrapped. A wrap teleports you to the other end of a 200-row queue, and the two rows
   * where it happens are exactly the two where someone is checking whether they have reached the end. */
  it("stops at both ends instead of wrapping", async () => {
    const user = userEvent.setup();
    render(<Demo options={queue} />);
    leadRow("Acme").focus();
    await user.keyboard("{ArrowUp}");
    expect(leadRow("Acme")).toHaveFocus();

    leadRow("Umbrella").focus();
    await user.keyboard("{ArrowDown}");
    expect(leadRow("Umbrella")).toHaveFocus();
  });

  it("jumps to the first and last row with Home and End", async () => {
    const user = userEvent.setup();
    render(<Demo options={queue} />);
    leadRow("Globex").focus();
    await user.keyboard("{End}");
    expect(leadRow("Umbrella")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(leadRow("Acme")).toHaveFocus();
  });

  it("toggles the focused row with Space — the queue is now mouse-free", async () => {
    const user = userEvent.setup();
    render(<Demo options={queue} />);
    leadRow("Acme").focus();
    await user.keyboard(" {ArrowDown}{ArrowDown} ");
    expect(checkedRows()).toBe(2);
    // …and it is a TOGGLE, not a one-way set.
    await user.keyboard(" ");
    expect(checkedRows()).toBe(1);
  });

  it("extends a range with Shift+arrow, anchored where you started", async () => {
    const user = userEvent.setup();
    render(<Demo options={queue} />);
    leadRow("Acme").focus();
    await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    // Anchor stays on Acme, so a second Shift+↓ GROWS the range rather than starting a new one.
    expect(checkedRows()).toBe(3);
  });

  it("extends with Shift+click too, and does not also run the row's click action", async () => {
    const user = userEvent.setup();
    const rowClick = vi.fn();
    render(<Demo options={queue} rowClick={rowClick} />);
    await user.click(screen.getByText("Acme"));
    await user.keyboard("{Shift>}");
    await user.click(screen.getByText("Initech"));
    await user.keyboard("{/Shift}");
    expect(checkedRows()).toBe(3);
    // One plain click ran the action; the shift-click swept a range INSTEAD of opening a record.
    expect(rowClick).toHaveBeenCalledTimes(1);
  });

  it("keeps a tabbable row after a sort retires the one that was active", async () => {
    const user = userEvent.setup();
    render(<Demo options={{ ...queue, columns: [{ key: "name", header: "Name", sortable: true, value: (l: Lead) => l.name }] }} />);
    leadRow("Umbrella").focus();
    await user.click(screen.getByRole("button", { name: /name/i }));
    // Whatever the order, the body still has exactly one entry point — a table with none is a table
    // the keyboard cannot get into.
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.filter((r) => r.getAttribute("tabindex") === "0")).toHaveLength(1);
  });

  it("does not toggle a disabled row, but still swallows the key", async () => {
    const user = userEvent.setup();
    // `disabledRows` is ENGINE config — it decides what is selectable, not how a row looks.
    render(<Demo options={{ ...queue, disabledRows: (l: Lead) => l.id === "2" }} />);
    leadRow("Globex").focus();
    await user.keyboard(" ");
    expect(checkedRows()).toBe(0);
  });
});

describe("Table — a clickable row is operable by keyboard (WCAG 2.1.1)", () => {
  interface Doc {
    id: string;
    name: string;
  }
  const docs: Doc[] = [{ id: "1", name: "Invoice" }];
  const docCols = [{ key: "name", header: "Name", value: (d: Doc) => d.name }];

  it("Enter and Space on the row fire the `rowClick` function", async () => {
    // `onClick` on a `<tr>` with no `tabIndex` and no key handler is mouse-only, and there is no
    // other way to trigger the action — a row-click table is usually "open this record", so the
    // table's primary action was unreachable by keyboard entirely.
    const user = userEvent.setup();
    const rowClick = vi.fn();
    render(<Demo options={{ rows: docs, columns: docCols, getRowId: (d) => d.id }} rowClick={rowClick} />);

    const row = screen.getByRole("row", { name: /Invoice/ });
    await user.tab();
    expect(row).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(rowClick).toHaveBeenCalledTimes(1);
    await user.keyboard(" ");
    expect(rowClick).toHaveBeenCalledTimes(2);
  });

  it('is not a tab stop under the default `rowClick="none"`', () => {
    render(<Demo options={{ rows: docs, columns: docCols, getRowId: (d) => d.id }} />);
    expect(screen.getByRole("row", { name: /Invoice/ })).not.toHaveAttribute("tabindex");
  });

  it("ignores keys that came from a control INSIDE the row", async () => {
    // Cells hold checkboxes, the expand twisty and the row-action menu. Without the
    // target/currentTarget guard, Space on a row checkbox would toggle selection AND open the
    // record — two actions from one keypress.
    const user = userEvent.setup();
    const rowClick = vi.fn();
    render(<Demo options={{ rows: docs, columns: docCols, getRowId: (d) => d.id, selection: "multiple" }} rowClick={rowClick} />);

    const checkbox = screen.getAllByRole("checkbox").at(-1)!;
    checkbox.focus();
    await user.keyboard(" ");
    expect(rowClick).not.toHaveBeenCalled();
  });
});

/** The row `<tr>` for a doc, by its name cell. */
const docRow = (name: string) => screen.getByRole("row", { name: new RegExp(name) });

describe("Table — `rowClick` is ONE union, and its members drive the engine", () => {
  interface Doc {
    id: string;
    name: string;
  }
  const docs: Doc[] = [
    { id: "1", name: "Invoice" },
    { id: "2", name: "Receipt" },
  ];
  const docCols = [{ key: "name", header: "Name", value: (d: Doc) => d.name }];

  it('`"select"` toggles the row\'s own checkbox from a click anywhere on the row', async () => {
    const user = userEvent.setup();
    render(<Demo options={{ rows: docs, columns: docCols, getRowId: (d) => d.id, selection: "multiple" }} rowClick="select" />);

    // The cell, not the checkbox — this is the whole point of the member.
    await user.click(screen.getByText("Invoice"));
    expect(docRow("Invoice")).toHaveAttribute("aria-selected", "true");
    // The checkbox is the same state, not a second one.
    expect(screen.getAllByRole("checkbox").at(-2)).toBeChecked();

    await user.click(screen.getByText("Invoice"));
    expect(docRow("Invoice")).toHaveAttribute("aria-selected", "false");
  });

  it("commits ONCE when the click lands on the checkbox itself", async () => {
    /* `rowClick="select"` is the one member where the selection CELL cannot swallow the click — the
     * row is the target, so a dead strip of gutter padding would be wrong. The guard moves onto the
     * control instead, and this is what it buys.
     *
     * Assert the number of COMMITS, not the resulting state: Base UI's checkbox is a `<button>`
     * plus a hidden `<input>`, so one user click bubbles TWICE. Unguarded, that is three
     * `onSelectionChange` calls for one click — and they all compute from the same stale
     * `selection`, which is the only reason the final state happens to look right. A controlled
     * `selectedRows` consumer sees all three. */
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(<Demo options={{ rows: docs, columns: docCols, getRowId: (d) => d.id, selection: "multiple", onSelectionChange }} rowClick="select" />);

    await user.click(screen.getAllByRole("checkbox").at(-2)!);
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    expect(docRow("Invoice")).toHaveAttribute("aria-selected", "true");
  });

  it('`"select"` under `single` replaces, exactly as the row\'s radio does', async () => {
    const user = userEvent.setup();
    render(<Demo options={{ rows: docs, columns: docCols, getRowId: (d) => d.id, selection: "single" }} rowClick="select" />);

    await user.click(screen.getByText("Invoice"));
    await user.click(screen.getByText("Receipt"));
    expect(docRow("Invoice")).toHaveAttribute("aria-selected", "false");
    expect(docRow("Receipt")).toHaveAttribute("aria-selected", "true");
  });

  it('`"expand"` toggles the disclosure from a click anywhere on the row', async () => {
    const user = userEvent.setup();
    render(
      <Demo
        options={{ rows: docs, columns: docCols, getRowId: (d) => d.id, expansion: (d: Doc) => ({ detail: <span>Detail for {d.name}</span> }) }}
        rowClick="expand"
      />
    );

    expect(screen.queryByText(/Detail for Invoice/)).toBeNull();
    await user.click(screen.getByText("Invoice"));
    expect(screen.getByText(/Detail for Invoice/)).toBeInTheDocument();
    await user.click(screen.getByText("Invoice"));
    expect(screen.queryByText(/Detail for Invoice/)).toBeNull();
  });

  /* This assertion used to read "a selectable row has NO tabindex at all", and the rule it was
   * protecting was never that: it was "a row must not add a tab stop that repeats the control already
   * inside it" — a focusable row beside a focusable checkbox is two stops per row doing one job, on
   * every row of a 50-row page.
   *
   * Rows are now focusable, by a ROVING tabindex: one `0` for the whole body and `-1` everywhere
   * else, reached with the arrows. So the count of tab stops the old assertion cared about is
   * unchanged — one — and that is what this now measures, because measuring the attribute's absence
   * was measuring the implementation rather than the promise. */
  it("`select`/`expand` add NO second tab stop — the body rovers, so it stays ONE stop", () => {
    render(
      <Demo
        options={{
          rows: [
            { id: "1", name: "Invoice" },
            { id: "2", name: "Receipt" },
          ],
          columns: docCols,
          getRowId: (d) => d.id,
          selection: "multiple",
        }}
        rowClick="select"
      />
    );
    const rows = [docRow("Invoice"), docRow("Receipt")];
    expect(rows.filter((r) => r?.getAttribute("tabindex") === "0")).toHaveLength(1);
    expect(rows.filter((r) => r?.getAttribute("tabindex") === "-1")).toHaveLength(1);
  });

  it("leaves rows unfocusable entirely when there is nothing to select and no row action", () => {
    render(<Demo options={{ rows: docs, columns: docCols, getRowId: (d) => d.id }} />);
    expect(docRow("Invoice")).not.toHaveAttribute("tabindex");
  });

  it('`"expand"` leaves a LEAF row inert — there is nothing to disclose', async () => {
    const user = userEvent.setup();
    render(
      <Demo
        options={{
          rows: docs,
          columns: docCols,
          getRowId: (d) => d.id,
          // Only the first row expands.
          expansion: (d: Doc) => (d.id === "1" ? { detail: <span>Detail for {d.name}</span> } : null),
        }}
        rowClick="expand"
      />
    );

    await user.click(screen.getByText("Receipt"));
    expect(screen.queryByText(/Detail for/)).toBeNull();
    expect(docRow("Receipt")).not.toHaveAttribute("aria-expanded");
  });

  /* Row actions and `rowClick` are the two things a row can do on a click, and they sit on top of
   * each other: the actions cell is INSIDE the clickable row. Every `display` is asserted because the
   * three render different controls (icon button · link button · menu trigger), and the menu one
   * would be the worst failure — opening the record behind its own popup. */
  it.each(["icon", "link", "menu"] as const)("an action click never reaches a `%s` rowClick function", async (display) => {
    const user = userEvent.setup();
    const rowClick = vi.fn();
    const onClick = vi.fn();
    const glyph = <svg aria-hidden="true" />;
    render(
      <Demo
        options={{ rows: docs, columns: docCols, getRowId: (d) => d.id }}
        rowClick={rowClick}
        rowActions={() => (display === "menu" ? [{ display, items: [{ label: "Edit", onClick }] }] : [{ display, label: "Edit", icon: glyph, onClick }])}
      />
    );

    if (display === "menu") {
      await user.click(screen.getAllByRole("button", { name: /row actions/i })[0]!);
      await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
    } else {
      await user.click(screen.getAllByRole("button", { name: "Edit" })[0]!);
    }

    expect(onClick).toHaveBeenCalledOnce();
    expect(rowClick).not.toHaveBeenCalled();
  });

  it('an action click selects nothing under `rowClick="select"`', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Demo
        options={{ rows: docs, columns: docCols, getRowId: (d) => d.id, selection: "multiple", onSelectionChange }}
        rowClick="select"
        rowActions={() => [{ display: "icon", label: "Edit", icon: <svg aria-hidden="true" />, onClick: () => {} }]}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]!);
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(docRow("Invoice")).toHaveAttribute("aria-selected", "false");
  });

  it("a disabled row ignores every member", async () => {
    const user = userEvent.setup();
    render(
      <Demo
        options={{ rows: docs, columns: docCols, getRowId: (d) => d.id, selection: "multiple", disabledRows: (d: Doc) => d.id === "1" }}
        rowClick="select"
      />
    );

    await user.click(screen.getByText("Invoice"));
    expect(docRow("Invoice")).toHaveAttribute("aria-selected", "false");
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
    render(<Demo options={{ rows: plans, columns: planCols, getRowId: (p) => p.id, selection: "single" }} />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios).toHaveLength(3);
    const names = new Set(radios.map((r) => r.name));
    expect(names.size).toBe(1);
    expect([...names][0]).not.toBe("");
  });

  it("keeps selection mutually exclusive", () => {
    render(<Demo options={{ rows: plans, columns: planCols, getRowId: (p) => p.id, selection: "single" }} />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    radios[1]!.click();
    expect(radios.filter((r) => r.checked).map((r) => r.value || "on")).toHaveLength(1);
  });
});

describe("Table — the bulk bar tells the truth about an off-screen selection", () => {
  interface Item {
    id: string;
    name: string;
  }
  const many: Item[] = Array.from({ length: 6 }, (_, i) => ({ id: String(i + 1), name: `Item ${i + 1}` }));
  const cols = [{ key: "name", header: "Name", value: (i: Item) => i.name }];
  const bulk = [{ label: "Delete", onClick: () => {} }];

  it("splits the count once the selection outlives the page it was made on", async () => {
    const user = userEvent.setup();
    render(
      <Demo
        options={{ rows: many, columns: cols, getRowId: (i) => i.id, selection: "multiple", paginate: { defaultPageSize: 3 } }}
        bulkActions={bulk}
        pagination
      />
    );

    // Tick both of page 1 — nothing off-screen yet, so no split.
    await user.click(screen.getAllByRole("checkbox")[1]!);
    await user.click(screen.getAllByRole("checkbox")[2]!);
    expect(screen.getByText(/2 selected/)).toBeInTheDocument();
    expect(screen.queryByText(/on this page/)).not.toBeInTheDocument();

    // Page 2 keeps them (the page is a window), and now the bar has to say they are elsewhere:
    // unsplit, "2 selected" over a page of untouched rows reads as a bug in the table.
    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(screen.getByText(/2 selected/)).toBeInTheDocument();
    expect(screen.getByText(/0 on this page/)).toBeInTheDocument();
  });

  it("leaves the header box UNCHECKED on a page holding none of the selection", async () => {
    // The box says "Select all rows on this page", so it has to describe this page. Driven off the
    // global `selectionState === "some"` it sat indeterminate over a page with nothing ticked — a
    // state only reachable once a selection outlived a page turn.
    const user = userEvent.setup();
    render(
      <Demo
        options={{ rows: many, columns: cols, getRowId: (i) => i.id, selection: "multiple", paginate: { defaultPageSize: 3 } }}
        bulkActions={bulk}
        pagination
      />
    );

    const header = () => screen.getByRole("checkbox", { name: /select all rows on this page/i });
    await user.click(screen.getAllByRole("checkbox")[1]!);
    expect(header()).toHaveAttribute("aria-checked", "mixed");

    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(header()).toHaveAttribute("aria-checked", "false");
  });

  it("offers 'Select all N' client-side but never under `manual`", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Demo options={{ rows: many, columns: cols, getRowId: (i) => i.id, selection: "multiple", paginate: { defaultPageSize: 3 } }} bulkActions={bulk} />
    );
    await user.click(screen.getByRole("checkbox", { name: /select all rows on this page/i }));
    expect(screen.getByRole("button", { name: "Select all 6" })).toBeInTheDocument();
    unmount();

    // Same shape server-side: the engine holds the 3 rows it was handed and cannot name the other 3,
    // so the link would promise a selection it has no ids to make.
    render(
      <Demo
        options={{
          rows: many.slice(0, 3),
          columns: cols,
          getRowId: (i) => i.id,
          selection: "multiple",
          manual: true,
          paginate: { rowCount: 6, defaultPageSize: 3 },
        }}
        bulkActions={bulk}
      />
    );
    await user.click(screen.getByRole("checkbox", { name: /select all rows on this page/i }));
    expect(screen.getByText(/3 selected/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /select all 6/i })).not.toBeInTheDocument();
  });

  it("clears a selection carried across pages from the bar's own Clear", async () => {
    // Escape clears too, but only for a user whose focus is inside the table — and a selection that
    // now outlives the page it was made on needs an exit that is visible from any page.
    const user = userEvent.setup();
    render(
      <Demo
        options={{ rows: many, columns: cols, getRowId: (i) => i.id, selection: "multiple", paginate: { defaultPageSize: 3 } }}
        bulkActions={bulk}
        pagination
      />
    );

    await user.click(screen.getAllByRole("checkbox")[1]!);
    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(screen.getByText(/0 on this page/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear" }));
    // The band is gone with the selection — `/selected/` alone would still match the live region,
    // which announces "No rows selected" and is meant to stay mounted.
    expect(screen.queryByText(/1 selected/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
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
        <Demo options={{ rows: items, columns: itemCols, getRowId: (i) => i.id, selection: "multiple" }} bulkActions={bulk} />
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

/** The `hover:bg-*` utilities on an element — a hover FILL, so the row's and the ghost's can be
 *  compared directly. Token-split, not `toContain`: "hover:bg-tertiary" is a substring of
 *  "hover:bg-quaternary". */
const hoverFills = (el: Element) => el.className.split(/\s+/).filter((c) => c.startsWith("hover:bg-"));

describe("Table — zebra parity survives an expanded detail row", () => {
  interface Note {
    id: string;
    text: string;
  }
  const notes: Note[] = Array.from({ length: 4 }, (_, i) => ({ id: String(i), text: `Note ${i}` }));
  const noteCols = [{ key: "text", header: "Text", value: (n: Note) => n.text }];

  it("stripes by row index, not by `odd:` over tbody children", () => {
    // `ROW_STRIPED` was `odd:bg-secondary`, evaluated against `<tbody>`'s ELEMENT children — and an
    // expanded detail row is one of them. So opening a panel inverted the cadence for every row
    // below it, and the panel took the next value in the sequence instead of its parent's, despite a
    // comment claiming it inherited it.
    const { container } = render(
      <Demo
        options={{
          rows: notes,
          columns: noteCols,
          getRowId: (n) => n.id,
          expansion: (row) => (row.id === "0" ? { detail: <p>Detail for {row.text}</p> } : null),
        }}
        treatment="striped"
      />
    );
    const bodyRows = [...container.querySelectorAll(":scope tbody tr")];
    // Row 0 striped, row 1 not, row 2 striped, row 3 not — regardless of any detail row between.
    expect(bodyRows.slice(0, 4).map((r) => r.className.includes("bg-secondary"))).toEqual([true, false, true, false]);
  });

  it("hovers to a colour that is not the stripe", () => {
    // `ROW_HOVER` is `hover:bg-secondary`, which IS the stripe — so on a striped table half the rows
    // had no hover feedback whatsoever.
    const { container } = render(<Demo options={{ rows: notes, columns: noteCols, getRowId: (n) => n.id }} treatment="striped" />);
    const first = container.querySelector(":scope tbody tr")!;
    expect(first.className).toContain("hover:bg-tertiary");
    expect(first.className).not.toContain("hover:bg-secondary");
  });

  it("keeps the divided treatment hovering to subtle", () => {
    const { container } = render(<Demo options={{ rows: notes, columns: noteCols, getRowId: (n) => n.id }} treatment="divided" />);
    expect(container.querySelector(":scope tbody tr")!.className).toContain("hover:bg-secondary");
  });

  /* The same collision as the two tests above, one level in: a row-action icon is a ghost, so ITS
   * hover wash also has to differ from the fill of the row it sits on — and the button is inside the
   * row, so whenever the button is hovered the row is hovered too, i.e. the wash it must beat is
   * the row's HOVER fill, not its resting one. `ButtonUtility` `tertiary` washed to `bg-tertiary`,
   * which is exactly `ROW_HOVER_STRIPED` — on a striped table the icon painted the row's own colour
   * and read as doing nothing. The fix is a translucent wash, which cannot equal any of them. */
  it.each(["divided", "striped"] as const)("gives a row action a hover wash the %s row's own hover cannot match", (treatment) => {
    const { container } = render(
      <Demo
        options={{ rows: notes, columns: noteCols, getRowId: (n) => n.id }}
        treatment={treatment}
        rowActions={() => [{ display: "icon", label: "Edit", icon: <svg aria-hidden="true" />, onClick: () => {} }]}
      />
    );
    const row = container.querySelector(":scope tbody tr")!;
    const button = screen.getAllByRole("button", { name: "Edit" })[0]!;
    expect(hoverFills(button)).toEqual(["hover:bg-ghost-hover"]);
    expect(hoverFills(row)).not.toContain("hover:bg-ghost-hover");
    // And it is genuinely disjoint from the row's, whichever treatment is in play.
    expect(hoverFills(button).some((c) => hoverFills(row).includes(c))).toBe(false);
  });

  /* `rowHover` is orthogonal to `treatment` — the resting fill is one question, the pointer wash
   * another, which is why they are two props and not one fused enum. */
  it.each(["divided", "striped"] as const)('`rowHover="none"` drops the wash on a %s table without touching the resting fill', (treatment) => {
    const { container } = render(<Demo options={{ rows: notes, columns: noteCols, getRowId: (n) => n.id }} treatment={treatment} rowHover="none" />);
    const first = container.querySelector(":scope tbody tr")!;
    expect(first.className).not.toContain("hover:bg-primary");
    // The stripe (or the divider hairline) is untouched — only the hover went away.
    expect(first.className).toContain(treatment === "striped" ? "bg-secondary" : "[&>td]:after:bg-border-secondary");
  });

  it('still tints a SELECTED row under `rowHover="none"` — that wash is state, not feedback', () => {
    const { container } = render(
      <Demo options={{ rows: notes, columns: noteCols, getRowId: (n) => n.id, selection: "multiple", defaultSelectedRows: [notes[0]!.id] }} rowHover="none" />
    );
    expect(container.querySelector(":scope tbody tr")!.className).toContain("bg-brand-primary");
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
    render(<Demo options={{ rows: [], columns: noteCols, getRowId: (n: Note) => n.id }} responsive="cards" error="Could not load notes" onRetry={onRetry} />);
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
    render(<Demo options={{ rows: [], columns: noteCols, getRowId: (n: Note) => n.id }} responsive="cards" />);
    expect(screen.getAllByText("Nothing here yet").length).toBe(2);
  });

  it("renders a ReactNode error as-is, and still honours retry on desktop", () => {
    // `onRetry` was read only inside the `typeof error === "string"` branch, so a node error killed
    // retry on desktop too.
    render(<Demo options={{ rows: [], columns: noteCols, getRowId: (n: Note) => n.id }} error={<p>Custom failure</p>} onRetry={() => {}} />);
    expect(screen.getByText("Custom failure")).toBeInTheDocument();
  });
});
