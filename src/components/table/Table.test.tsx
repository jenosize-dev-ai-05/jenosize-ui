import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Table } from "./Table";
import { useTable } from "./use-table";

import type { TableColumns } from "./columns";

interface Member {
  id: string;
  name: string;
  role: string;
  seats: number;
}

const ROWS: Member[] = [
  { id: "1", name: "Olivia Rhye", role: "Admin", seats: 4 },
  { id: "2", name: "Phoenix Baker", role: "Member", seats: 2 },
  { id: "3", name: "Lana Steiner", role: "Viewer", seats: 7 },
];

const COLUMNS: TableColumns<Member, "name" | "role" | "seats"> = [
  { key: "name", header: "Name", sortable: true, grow: true },
  { key: "role", header: "Role" },
  { key: "seats", header: "Seats", align: "end", sortable: true },
];

const base = { rows: ROWS, columns: COLUMNS, getRowId: (row: Member) => row.id } as const;

describe("Table — rendering", () => {
  it("renders a header cell per column and a row per record", () => {
    render(<Table {...base} caption="Members" />);
    expect(screen.getByRole("columnheader", { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /seats/i })).toBeInTheDocument();
    // 1 header row + 3 data rows
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getByText("Olivia Rhye")).toBeInTheDocument();
  });

  it("styles from semantic tokens only — no raw ramp stops", () => {
    const { container } = render(<Table {...base} />);
    const html = container.innerHTML;
    expect(html).not.toMatch(/-(gray|brand|success|warning|error)-\d{2,3}\b/);
    expect(container.querySelector("table")?.closest("div")?.parentElement?.className).toMatch(/bg-bg/);
  });

  it("applies tabular-nums to an end-aligned column, because it holds quantities", () => {
    render(<Table {...base} />);
    const cell = screen.getByText("4").closest("td");
    expect(cell?.className).toMatch(/tabular-nums/);
  });

  it("renders a visually-hidden caption when given one", () => {
    render(<Table {...base} caption="Team members" />);
    expect(screen.getByText("Team members")).toHaveClass("sr-only");
  });
});

describe("Table — sorting", () => {
  it("cycles asc → desc → none and reports it through aria-sort", async () => {
    const user = userEvent.setup();
    render(<Table {...base} />);
    const header = screen.getByRole("columnheader", { name: /name/i });
    expect(header).toHaveAttribute("aria-sort", "none");

    await user.click(within(header).getByRole("button", { name: /name/i }));
    expect(header).toHaveAttribute("aria-sort", "ascending");

    await user.click(within(header).getByRole("button", { name: /name/i }));
    expect(header).toHaveAttribute("aria-sort", "descending");

    await user.click(within(header).getByRole("button", { name: /name/i }));
    expect(header).toHaveAttribute("aria-sort", "none");
  });

  it("actually reorders the rows", async () => {
    const user = userEvent.setup();
    render(<Table {...base} />);
    await user.click(screen.getByRole("button", { name: /name/i }));
    const firstNameCell = screen.getAllByRole("cell").find((c) => /Rhye|Baker|Steiner/.test(c.textContent ?? ""));
    expect(firstNameCell?.textContent).toBe("Lana Steiner");
  });

  it("does not make a non-sortable column look sortable", () => {
    render(<Table {...base} />);
    const role = screen.getByRole("columnheader", { name: /role/i });
    expect(role).not.toHaveAttribute("aria-sort");
    expect(within(role).queryByRole("button")).toBeNull();
  });
});

describe("Table — selection", () => {
  it("multiple renders a checkbox column with a working select-all", async () => {
    const user = userEvent.setup();
    render(<Table {...base} selection="multiple" />);

    const selectAll = screen.getByRole("checkbox", { name: /select all rows on this page/i });
    // Base UI's Checkbox is a button with `role="checkbox"`, so the state lives in `aria-checked`
    // — which is also the contract assistive tech actually reads.
    expect(selectAll).toHaveAttribute("aria-checked", "false");

    await user.click(selectAll);
    const rowBoxes = screen.getAllByRole("checkbox", { name: /select row/i });
    for (const box of rowBoxes) {
      expect(box).toHaveAttribute("aria-checked", "true");
    }
    expect(selectAll).toHaveAttribute("aria-checked", "true");

    await user.click(selectAll);
    expect(selectAll).toHaveAttribute("aria-checked", "false");
  });

  it("reports a partial page selection as indeterminate on the select-all box", async () => {
    const user = userEvent.setup();
    render(<Table {...base} selection="multiple" />);
    await user.click(screen.getAllByRole("checkbox", { name: /select row/i })[0]!);
    expect(screen.getByRole("checkbox", { name: /select all rows on this page/i })).toHaveAttribute("aria-checked", "mixed");
  });

  it("single renders radios and NO select-all — there is nothing to select all of", () => {
    render(<Table {...base} selection="single" />);
    expect(screen.queryByRole("checkbox", { name: /select all/i })).toBeNull();
    expect(screen.getAllByRole("radio", { name: /select row/i })).toHaveLength(3);
  });

  it("single selection replaces rather than accumulates", async () => {
    const user = userEvent.setup();
    render(<Table {...base} selection="single" />);
    const radios = screen.getAllByRole("radio", { name: /select row/i });
    await user.click(radios[0]!);
    await user.click(radios[2]!);
    expect((radios[0] as HTMLInputElement).checked).toBe(false);
    expect((radios[2] as HTMLInputElement).checked).toBe(true);
  });

  it("marks a selected row distinctly from a hovered one", async () => {
    const user = userEvent.setup();
    render(<Table {...base} selection="multiple" />);
    await user.click(screen.getAllByRole("checkbox", { name: /select row/i })[0]!);
    const row = screen.getByText("Olivia Rhye").closest("tr");
    expect(row).toHaveAttribute("data-selected");
    // The selected fill is the brand wash, NOT the same subtle surface hover uses.
    expect(row?.className).toMatch(/bg-bg-brand-soft/);
  });

  it("renders no selection column when selection is none", () => {
    render(<Table {...base} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});

describe("Table — states", () => {
  it("shows skeleton rows while loading and keeps the header mounted", () => {
    render(<Table {...base} rows={[]} loading loadingRows={3} />);
    expect(screen.getByRole("columnheader", { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
  });

  it("distinguishes 'no data' from 'nothing matched'", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Table {...base} rows={[]} />);
    expect(screen.getByText(/nothing here yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /clear filters/i })).toBeNull();

    rerender(<Table {...base} toolbar={{ search: true }} />);
    await user.type(screen.getByRole("textbox", { name: /search/i }), "zzzz");
    expect(screen.getByText(/no matching results/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /clear filters/i })).toBeInTheDocument();
  });

  it("names the search term when there is one — 'no results' should say what found none", async () => {
    const user = userEvent.setup();
    render(<Table {...base} toolbar={{ search: true }} />);
    await user.type(screen.getByRole("textbox", { name: /search/i }), "Stripe");
    expect(screen.getByText(/your search “Stripe” did not match any rows/i)).toBeInTheDocument();
  });

  it("does not quote an empty query when only a filter is narrowing", async () => {
    const user = userEvent.setup();
    const columns: TableColumns<Member, "name" | "role" | "seats"> = [
      { key: "name", header: "Name", grow: true },
      { key: "role", header: "Role", filter: { kind: "text" } },
      { key: "seats", header: "Seats", align: "end" },
    ];
    render(<Table {...base} columns={columns} toolbar={{ search: true }} />);
    // Narrow via the FILTER, leaving the search box untouched — `isFiltered` is true either way.
    await user.type(screen.getByRole("textbox", { name: /role/i }), "zzzz");
    expect(screen.getByText(/no matching results/i)).toBeInTheDocument();
    expect(screen.getByText(/try a different search, or clear the filters to see everything/i)).toBeInTheDocument();
    expect(screen.queryByText(/your search/i)).toBeNull();
  });

  it("renders an error state with a retry", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<Table {...base} rows={[]} error="Couldn't load members" onRetry={onRetry} />);
    expect(screen.getByText("Couldn't load members")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("Table — row actions", () => {
  it("renders one labelled control per action", () => {
    render(
      <Table
        {...base}
        rowActions={{
          variant: "icons",
          items: () => [
            { label: "Edit", onClick: () => {} },
            { label: "Delete", tone: "error", onClick: () => {} },
          ],
        }}
      />
    );
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(3);
  });

  it("routes a confirm-guarded action through a dialog instead of firing straight away", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Table
        {...base}
        rowActions={{
          variant: "icons",
          items: () => [{ label: "Delete", tone: "error", onClick, confirm: { title: "Delete member?", confirmLabel: "Delete" } }],
        }}
      />
    );
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]!);
    expect(onClick).not.toHaveBeenCalled();
    expect(await screen.findByText("Delete member?")).toBeInTheDocument();
  });
});

describe("Table — expansion", () => {
  interface Dept {
    id: string;
    name: string;
    children?: Dept[];
  }
  const DEPTS: Dept[] = [
    { id: "eng", name: "Engineering", children: [{ id: "eng-web", name: "Web" }] },
    { id: "ops", name: "Operations" },
  ];
  const DEPT_COLUMNS: TableColumns<Dept, "name"> = [{ key: "name", header: "Department" }];

  it("renders a chevron only on rows that can expand", () => {
    render(<Table rows={DEPTS} columns={DEPT_COLUMNS} getRowId={(d) => d.id} expansion={(d) => (d.children?.length ? { children: d.children } : null)} />);
    expect(screen.getAllByRole("button", { name: /expand row/i })).toHaveLength(1);
  });

  it("reveals children on expand and keeps a STABLE table role", async () => {
    // The table used to promote itself to `role="treegrid"` as soon as a child row rendered.
    // That was unstable — the role changed under assistive tech mid-interaction, at the exact
    // moment the user pressed Enter — and unearned, because `treegrid` promises two-dimensional
    // arrow-key navigation that this component does not implement. A native table that says
    // `aria-expanded` is honest; one that claims treegrid without the keyboard model is worse
    // than the plain table, because AT leaves browse mode and then the arrow keys do nothing.
    const user = userEvent.setup();
    render(<Table rows={DEPTS} columns={DEPT_COLUMNS} getRowId={(d) => d.id} expansion={(d) => (d.children?.length ? { children: d.children } : null)} />);
    expect(screen.queryByText("Web")).toBeNull();
    expect(screen.getByRole("table")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /expand row/i }));
    expect(screen.getByText("Web")).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.queryByRole("treegrid")).toBeNull();
  });

  it("renders a detail panel spanning every visible column", async () => {
    const user = userEvent.setup();
    render(<Table {...base} expansion={(row) => ({ detail: <p>Lines for {row.name}</p> })} />);
    await user.click(screen.getAllByRole("button", { name: /expand row/i })[0]!);
    const detail = screen.getByText(/lines for olivia rhye/i).closest("td");
    // 3 data columns + the injected chevron gutter
    expect(detail).toHaveAttribute("colspan", "4");
  });
});

describe("Table — a11y", () => {
  it("has no axe violations in its default state", async () => {
    const { container } = render(<Table {...base} caption="Members" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with selection, actions and a toolbar", async () => {
    const { container } = render(
      <Table
        {...base}
        caption="Members"
        selection="multiple"
        toolbar={{ search: true, columnVisibility: true }}
        rowActions={{ variant: "icons", items: () => [{ label: "Edit", onClick: () => {} }] }}
        pagination
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

const selectAllRows = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getAllByRole("checkbox", { name: /select all/i })[0]!);
};

describe("Table — bulk actions", () => {
  it("routes a `confirm` bulk action through the dialog instead of firing it", async () => {
    // `BulkAction.confirm` was declared in the type, documented, and published in the API
    // snapshot while NOTHING read it — the shared ConfirmAction dialog was wired for row actions
    // only. A bulk Delete carrying a confirm destroyed the selection on the first click.
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Table {...base} selection="multiple" bulkActions={[{ label: "Delete", tone: "error", confirm: { title: "Delete 3 members?" }, onClick }]} />);

    await selectAllRows(user);
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onClick).not.toHaveBeenCalled();
    expect(await screen.findByText("Delete 3 members?")).toBeInTheDocument();
  });

  it("fires the bulk action with the selected ids once confirmed", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Table {...base} selection="multiple" bulkActions={[{ label: "Archive", confirm: { title: "Archive?" }, onClick }]} />);

    await selectAllRows(user);
    await user.click(screen.getByRole("button", { name: "Archive" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Archive" }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect([...onClick.mock.calls[0]![0]]).toEqual(["1", "2", "3"]);
  });

  it("a bulk action WITHOUT `confirm` still fires immediately", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Table {...base} selection="multiple" bulkActions={[{ label: "Export", onClick }]} />);

    await selectAllRows(user);
    await user.click(screen.getByRole("button", { name: "Export" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Table — a shared useTable never hides rows without a pager", () => {
  const MANY: Member[] = Array.from({ length: 25 }, (_, i) => ({ id: String(i + 1), name: `Person ${i + 1}`, role: "Member", seats: 1 }));

  function NoPager() {
    const table = useTable<Member, "name" | "role" | "seats">({ rows: MANY, columns: COLUMNS, getRowId: (r) => r.id, paginate: false });
    return <Table rows={MANY} columns={COLUMNS} getRowId={(r) => r.id} table={table} pagination={false} />;
  }

  function Shared() {
    // The composition docs/components/table.md RECOMMENDS for a toolbar or a URL sync — and it
    // silently rendered rows 1-10 of 25 with no footer, because `useTable` defaults
    // `paginate: true` while `<Table>` derives it from the `pagination` prop and defaults to
    // false. 15 rows were unreachable with no warning of any kind.
    const table = useTable<Member, "name" | "role" | "seats">({ rows: MANY, columns: COLUMNS, getRowId: (r) => r.id });
    return <Table rows={MANY} columns={COLUMNS} getRowId={(r) => r.id} table={table} />;
  }

  it("shows the pager when the engine is slicing, even with no `pagination` prop", () => {
    render(<Shared />);
    expect(screen.getByText("Person 1")).toBeInTheDocument();
    expect(screen.queryByText("Person 25")).toBeNull(); // page 1 of 3 — genuinely sliced
    expect(screen.getByRole("navigation", { name: /pagination/i })).toBeInTheDocument();
  });

  it("still lets an explicit `pagination={false}` opt out", () => {
    render(<NoPager />);
    expect(screen.getByText("Person 25")).toBeInTheDocument(); // nothing sliced
    expect(screen.queryByRole("navigation", { name: /pagination/i })).toBeNull();
  });
});
