/* Type-level probes for the Table generics. Checked by `pnpm typecheck`, not run by vitest
 * (the `include` glob is `*.test.{ts,tsx}`, which this deliberately does not match).
 *
 * Every `@ts-expect-error` here MUST error. If a guarantee regresses, the unused-directive check
 * turns the silent loss into a build failure — that is the whole point of the file. */
import * as React from "react";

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
