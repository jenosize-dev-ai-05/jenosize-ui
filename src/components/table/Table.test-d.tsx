/* Type-level probes for the Table generics. Checked by `pnpm typecheck`, not run by vitest
 * (the `include` glob is `*.test.{ts,tsx}`, which this deliberately does not match).
 *
 * Every `@ts-expect-error` here MUST error. If a guarantee regresses, the unused-directive check
 * turns the silent loss into a build failure — that is the whole point of the file. */
import * as React from "react";

import { Table } from "./Table";
import { useTable } from "./use-table";

import type { TableColumns } from "./columns";

interface User {
  id: string;
  name: string;
  status: "active" | "invited";
  seats: number;
}

const rows: readonly User[] = [];
const getRowId = (row: User) => row.id;

/* `as const`-style narrow key union — this is what makes the probes below bite. A widened
 * annotation (`TableColumns<User>`) degrades `K` to `string` and silently kills every guarantee,
 * which is exactly the failure mode recorded for the list controls' `value`↔`options` generic. */
const columns = [
  { key: "name", header: "Name", sortable: true },
  { key: "status", header: "Status", cell: (row: User) => <span>{row.status}</span> },
  { key: "seats", header: "Seats", align: "end", sortable: true },
] as const satisfies TableColumns<User, "name" | "status" | "seats">;

export function Probe() {
  // ── sort key is checked against the declared columns ──────────────────────
  useTable({ rows, columns, getRowId, defaultSort: { key: "name", dir: "asc" } });
  // @ts-expect-error — "nope" is not a declared column key
  useTable({ rows, columns, getRowId, defaultSort: { key: "nope", dir: "asc" } });
  // @ts-expect-error — "sideways" is not a SortDirection
  useTable({ rows, columns, getRowId, defaultSort: { key: "name", dir: "sideways" } });

  const table = useTable({ rows, columns, getRowId });

  // ── the imperative surface is keyed the same way ──────────────────────────
  table.toggleSort("seats");
  // @ts-expect-error — not a declared column key
  table.toggleSort("email");
  table.setFilter("status", { kind: "facet", values: ["active"] });
  // @ts-expect-error — not a declared column key
  table.setFilter("email", { kind: "text", value: "x" });
  // @ts-expect-error — a facet filter value carries `values`, not `value`
  table.setFilter("status", { kind: "facet", value: "active" });
  table.setColumnVisible("seats", false);
  // @ts-expect-error — not a declared column key
  table.setColumnVisible("nope", false);

  return null;
}

/**
 * ONE state owner. `<Table>` renders an engine and takes nothing that could describe a second one —
 * the duplicate channel was real (`<Table table rows columns getRowId expansion />`), and it let a
 * caller hand the view a different `getRowId` from the one driving selection.
 */
export function StateOwnerProbes() {
  const table = useTable({ rows, columns, getRowId, selection: "multiple" });

  <Table table={table} pagination />;
  <Table table={table} pagination="compact" />;
  <Table table={table} pagination={{ goto: true, align: "end", color: "neutral", siblingCount: 0 }} />;

  /* `pagination={{ … }}` is VIEW-only, and this block is the only thing enforcing that: `state:check`
   * compares top-level prop names and cannot see inside an object, so a `pageSize` there would be a
   * second state owner with every gate green. */
  // @ts-expect-error — `pageSize` is the engine's; `useTable({ pageSize })` owns it
  <Table table={table} pagination={{ pageSize: 25 }} />;
  // @ts-expect-error — so is the page itself
  <Table table={table} pagination={{ page: 2 }} />;
  // @ts-expect-error — and whether to slice at all
  <Table table={table} pagination={{ paginate: false }} />;
  // @ts-expect-error — `pageSizeOptions` stays a top-level prop, so the select's contents have ONE home
  <Table table={table} pagination={{ pageSizeOptions: [5, 10] }} />;

  // @ts-expect-error — the engine is not optional; there is no self-managed mode
  <Table pagination />;
  // @ts-expect-error — `rows` lives on `useTable`, never on the view
  <Table table={table} rows={rows} />;
  // @ts-expect-error — `columns` too
  <Table table={table} columns={columns} />;
  // @ts-expect-error — and `getRowId`, which is exactly the one that could silently disagree
  <Table table={table} getRowId={getRowId} />;
  // @ts-expect-error — `expansion` is engine config: it decides sub-rows, not just chrome
  <Table table={table} expansion={() => null} />;
  // @ts-expect-error — `manual`/`rowCount`/`defaultSort`/`defaultPageSize` were silently dead here
  <Table table={table} manual rowCount={99} />;
  // @ts-expect-error — `selection` decides what selecting MEANS, so the engine owns it too
  <Table table={table} selection="single" />;

  return null;
}

export function ColumnProbes() {
  const bad = [
    // @ts-expect-error — `align` is start | end; centring a column is never the right call
    { key: "name", header: "Name", align: "center" },
  ] as const satisfies TableColumns<User, "name">;

  const badPin = [
    // @ts-expect-error — `pin` is start | end
    { key: "name", header: "Name", pin: "middle" },
  ] as const satisfies TableColumns<User, "name">;

  const badCell = [
    // @ts-expect-error — `notAField` does not exist on User
    { key: "name", header: "Name", cell: (row: User) => <span>{row.notAField}</span> },
  ] as const satisfies TableColumns<User, "name">;

  const badOverflow = [
    // @ts-expect-error — `overflow` is the OverflowMode union, not a boolean
    { key: "name", header: "Name", overflow: true },
  ] as const satisfies TableColumns<User, "name">;

  // One level of banding only — a group may not contain another group.
  const banded = [
    { header: "Contact", columns: [{ key: "name", header: "Name" }] },
    // @ts-expect-error — a group inside a group is not a TableColumn
    { header: "Nested", columns: [{ header: "Deeper", columns: [{ key: "seats" }] }] },
  ] as const satisfies TableColumns<User, "name" | "seats">;

  void bad;
  void badPin;
  void badCell;
  void badOverflow;
  void banded;
  return null;
}

export function ExpansionProbes() {
  interface Dept {
    id: string;
    name: string;
    children?: Dept[];
    lines?: React.ReactNode;
  }
  const depts: readonly Dept[] = [];
  const deptColumns = [{ key: "name", header: "Name" }] as const satisfies TableColumns<Dept, "name">;

  // A tree branch…
  useTable({
    rows: depts,
    columns: deptColumns,
    getRowId: (d: Dept) => d.id,
    expansion: (row) => (row.children?.length ? { children: row.children } : null),
  });

  // …or a detail panel…
  useTable({
    rows: depts,
    columns: deptColumns,
    getRowId: (d: Dept) => d.id,
    expansion: (row) => ({ detail: <div>{row.name}</div> }),
  });

  // …but NEVER both. This is the guarantee the `never` members buy: the contradiction is
  // unrepresentable, so no dev-warn has to police a state the type invented (AGENTS §4).
  useTable({
    rows: depts,
    columns: deptColumns,
    getRowId: (d: Dept) => d.id,
    // @ts-expect-error — `children` and `detail` are mutually exclusive by construction
    expansion: (row) => ({ children: row.children ?? [], detail: <div /> }),
  });

  return null;
}

export function RowActionProbes() {
  const table = useTable({ rows, columns, getRowId });

  const icon = <svg />;

  // A click action, optionally confirm-guarded…
  <Table table={table} rowActions={{ items: (row) => [{ label: "Edit", icon, onClick: () => void row }] }} />;
  <Table table={table} rowActions={{ items: () => [{ label: "Delete", icon, tone: "error", onClick: () => {}, confirm: { title: "Sure?" } }] }} />;

  // …or a link, which may still carry an `onClick` for the analytics/side-effect case.
  <Table table={table} rowActions={{ items: (row) => [{ label: "Open", icon, href: `/u/${row.id}` }] }} />;
  <Table table={table} rowActions={{ items: (row) => [{ label: "Open", icon, href: `/u/${row.id}`, onClick: () => {} }] }} />;

  // …but NEVER a confirmed link. A confirmation dialog is a JavaScript gate and the browser
  // follows a link before any gate can run, so the combination cannot work — unrepresentable
  // rather than dev-warned, same construction as `RowExpansion` (AGENTS §4).
  <Table
    table={table}
    // @ts-expect-error — `href` and `confirm` are mutually exclusive by construction
    rowActions={{ items: () => [{ label: "Open", icon, href: "/u/1", confirm: { title: "Sure?" } }] }}
  />;

  // The `icons` variant renders the glyph AS the button, so an icon-less action there is a blank
  // 32px square — the defect that made the whole Table page's actions column invisible. It is a
  // TYPE error, not a dev-warn, and the default variant IS `icons`, so omitting `variant` is held
  // to the same bar.
  // @ts-expect-error — `icon` is required on the `icons` branch
  <Table table={table} rowActions={{ items: () => [{ label: "Edit", onClick: () => {} }] }} />;
  // @ts-expect-error — …spelled out, same requirement
  <Table table={table} rowActions={{ variant: "icons", items: () => [{ label: "Edit", onClick: () => {} }] }} />;

  // `links` and `menu` carry the label, so there the icon stays optional.
  <Table table={table} rowActions={{ variant: "links", items: () => [{ label: "Edit", onClick: () => {} }] }} />;
  <Table table={table} rowActions={{ variant: "menu", items: () => [{ label: "Edit", onClick: () => {} }] }} />;

  // The `menu` variant renders through `DropdownMenu`, so it takes DropdownMenu's whole item
  // vocabulary — at least, and not less. All six kinds, discriminated structurally.
  <Table
    table={table}
    rowActions={{
      variant: "menu",
      items: (row) => [
        { group: "Manage", items: [{ label: "Edit", icon, onClick: () => void row }] },
        { separator: true },
        { label: "Move to", icon, items: [{ label: "Archive", onClick: () => {} }] },
        { type: "checkbox", label: "Pinned", defaultChecked: true },
        { type: "radio", label: "Priority", options: [{ value: "high", label: "High" }], defaultValue: "high" },
        { label: "Delete", icon, tone: "error", onClick: () => {}, confirm: { title: "Sure?" } },
      ],
    }}
  />;

  // A group / submenu nests `RowMenuItem`s, NOT bare menu rows — so `confirm` survives one level
  // down. That is the whole reason those two kinds are re-declared instead of reused.
  <Table
    table={table}
    rowActions={{
      variant: "menu",
      items: () => [{ group: "Danger", items: [{ label: "Delete", tone: "error", onClick: () => {}, confirm: { title: "Sure?" } }] }],
    }}
  />;

  // …and the confirmed-link rule still holds at depth.
  <Table
    table={table}
    rowActions={{
      variant: "menu",
      // @ts-expect-error — `href` and `confirm` are mutually exclusive, nested or not
      items: () => [{ group: "Danger", items: [{ label: "Open", href: "/u/1", confirm: { title: "Sure?" } }] }],
    }}
  />;

  // The extra kinds belong to the MENU. A separator is meaningless as an icon button or a link, so
  // the other two variants must not accept one.
  // @ts-expect-error — `{ separator: true }` is not a `RowAction`
  <Table table={table} rowActions={{ variant: "icons", items: () => [{ separator: true }] }} />;
  // @ts-expect-error — …nor on `links`
  <Table table={table} rowActions={{ variant: "links", items: () => [{ separator: true }] }} />;

  // `max` collapses an inline tail into a menu, so it means nothing to a variant that IS one menu.
  // It used to be declared here and documented "ignored" — a dead prop in the type (AGENTS §11).
  <Table table={table} rowActions={{ variant: "icons", items: () => [{ label: "Edit", icon }], max: 2 }} />;
  <Table table={table} rowActions={{ variant: "links", items: () => [{ label: "Edit" }], max: 2 }} />;
  // @ts-expect-error — `max` does not exist on the `menu` branch
  <Table table={table} rowActions={{ variant: "menu", items: () => [{ label: "Edit" }], max: 2 }} />;

  return null;
}

export function ColumnWidthProbes() {
  // Every member of the ONE sizing union is accepted: a number (a proportion), and the two named
  // regimes. `"fit"` is the default, named so it can be written rather than only omitted.
  const sized = [
    { key: "name", header: "Name", width: "grow" },
    { key: "status", header: "Status", width: 240 },
    { key: "seats", header: "Seats", width: "fit" },
  ] as const satisfies TableColumns<User, "name" | "status" | "seats">;
  useTable({ rows, columns: sized, getRowId });

  // The contradiction the old `width` + `grow` pair could spell is now unrepresentable. It mattered
  // because the loser was SILENT: an inline `style.width` beats the `w-full` class, so `grow` died
  // and the table rendered as plain proportional — green tests, green gates, wrong layout.
  useTable({
    rows,
    columns: [
      // @ts-expect-error — there is no `grow` prop; `"grow"` is a member of `width`
      { key: "name", header: "Name", width: 220, grow: true },
    ] as const satisfies TableColumns<User, "name">,
    getRowId,
  });

  // And a string outside the union is rejected rather than absorbed as a CSS length.
  useTable({
    rows,
    // @ts-expect-error — `"100%"` is not a member: a number is a proportion, not a CSS length
    columns: [{ key: "name", header: "Name", width: "100%" }] as const satisfies TableColumns<User, "name">,
    getRowId,
  });

  return null;
}
